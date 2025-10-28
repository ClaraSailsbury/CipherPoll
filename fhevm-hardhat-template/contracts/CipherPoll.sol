// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title CipherPoll - Encrypted Voting, Decrypted Truth
/// @author CipherPoll Team
/// @notice A privacy-preserving voting dApp using Zama FHEVM for encrypted on-chain voting
contract CipherPoll is SepoliaConfig {
    
    //////////////////////////////////////////////////////////////////////////////
    // TYPES & ENUMS
    //////////////////////////////////////////////////////////////////////////////
    
    enum VoteType {
        Single,    // Single choice voting
        Multiple   // Multiple choice voting
    }
    
    enum ProposalStatus {
        Active,     // Voting in progress
        Ended,      // Voting ended
        Decrypted   // Results decrypted
    }
    
    struct Proposal {
        uint256 id;
        address creator;
        string title;
        string description;
        string[] options;
        uint256 createTime;
        uint256 endTime;
        VoteType voteType;
        ProposalStatus status;
        bool revealed;
        uint256 totalVoters;
        uint256 minParticipants;
        bool allowEarlyEnd;
    }
    
    //////////////////////////////////////////////////////////////////////////////
    // STATE VARIABLES
    //////////////////////////////////////////////////////////////////////////////
    
    uint256 private _proposalCount;
    
    // proposalId => Proposal
    mapping(uint256 => Proposal) private _proposals;
    
    // proposalId => optionIndex => encrypted vote count
    mapping(uint256 => mapping(uint256 => euint64)) private _optionVotes;
    
    // proposalId => voter => hasVoted
    mapping(uint256 => mapping(address => bool)) private _hasVoted;
    
    // proposalId => voter => encrypted vote choice (for single vote) or vote array (for multiple)
    mapping(uint256 => mapping(address => euint64)) private _userVoteChoice;
    
    // user => proposalId[]
    mapping(address => uint256[]) private _userProposals;
    
    // user => proposalId[]
    mapping(address => uint256[]) private _userVotes;
    
    //////////////////////////////////////////////////////////////////////////////
    // EVENTS
    //////////////////////////////////////////////////////////////////////////////
    
    event ProposalCreated(
        uint256 indexed proposalId,
        address indexed creator,
        string title,
        uint256 endTime
    );
    
    event VoteCasted(
        uint256 indexed proposalId,
        address indexed voter
    );
    
    event VotingEnded(
        uint256 indexed proposalId,
        uint256 totalVoters
    );
    
    event ResultsRevealed(
        uint256 indexed proposalId
    );
    
    //////////////////////////////////////////////////////////////////////////////
    // MODIFIERS
    //////////////////////////////////////////////////////////////////////////////
    
    modifier proposalExists(uint256 proposalId) {
        require(proposalId < _proposalCount, "Proposal does not exist");
        _;
    }
    
    modifier onlyCreator(uint256 proposalId) {
        require(_proposals[proposalId].creator == msg.sender, "Only creator");
        _;
    }
    
    //////////////////////////////////////////////////////////////////////////////
    // PUBLIC FUNCTIONS
    //////////////////////////////////////////////////////////////////////////////
    
    /// @notice Create a new proposal
    /// @param title Proposal title (1-100 chars)
    /// @param description Proposal description (max 2000 chars)
    /// @param options Array of option strings (2-10 options)
    /// @param duration Duration in seconds from now
    /// @param voteType Single or Multiple choice
    /// @param minParticipants Minimum participants required (0 = no minimum)
    /// @param allowEarlyEnd Allow creator to end voting early
    /// @return proposalId The ID of the created proposal
    function createProposal(
        string calldata title,
        string calldata description,
        string[] calldata options,
        uint256 duration,
        VoteType voteType,
        uint256 minParticipants,
        bool allowEarlyEnd
    ) external returns (uint256 proposalId) {
        require(bytes(title).length >= 1 && bytes(title).length <= 100, "Invalid title length");
        require(bytes(description).length <= 2000, "Description too long");
        require(options.length >= 2 && options.length <= 10, "Must have 2-10 options");
        require(duration >= 1 minutes, "Duration must be at least 1 minute");
        
        // Validate all options
        for (uint i = 0; i < options.length; i++) {
            require(bytes(options[i]).length >= 1 && bytes(options[i]).length <= 50, "Invalid option length");
        }
        
        proposalId = _proposalCount++;
        
        Proposal storage proposal = _proposals[proposalId];
        proposal.id = proposalId;
        proposal.creator = msg.sender;
        proposal.title = title;
        proposal.description = description;
        proposal.options = options;
        proposal.createTime = block.timestamp;
        proposal.endTime = block.timestamp + duration;
        proposal.voteType = voteType;
        proposal.status = ProposalStatus.Active;
        proposal.revealed = false;
        proposal.totalVoters = 0;
        proposal.minParticipants = minParticipants;
        proposal.allowEarlyEnd = allowEarlyEnd;
        
        // Initialize encrypted vote counts to 0 for all options
        for (uint i = 0; i < options.length; i++) {
            _optionVotes[proposalId][i] = FHE.asEuint64(uint64(0));
            FHE.allowThis(_optionVotes[proposalId][i]);
        }
        
        _userProposals[msg.sender].push(proposalId);
        
        emit ProposalCreated(proposalId, msg.sender, title, proposal.endTime);
    }
    
    /// @notice Vote for a single option (Single choice voting)
    /// @param proposalId The proposal ID
    /// @param encryptedOption Encrypted option index
    /// @param inputProof Input proof for encrypted data
    function voteSingle(
        uint256 proposalId,
        externalEuint64 encryptedOption,
        bytes calldata inputProof
    ) external proposalExists(proposalId) {
        Proposal storage proposal = _proposals[proposalId];
        
        require(proposal.status == ProposalStatus.Active, "Voting not active");
        require(block.timestamp <= proposal.endTime, "Voting ended");
        require(!_hasVoted[proposalId][msg.sender], "Already voted");
        require(proposal.voteType == VoteType.Single, "Wrong vote type");
        
        // Verify and convert external encrypted input
        euint64 optionIndex = FHE.fromExternal(encryptedOption, inputProof);
        
        // Store user's encrypted vote choice
        _userVoteChoice[proposalId][msg.sender] = optionIndex;
        FHE.allow(optionIndex, msg.sender);
        FHE.allowThis(optionIndex);
        
        // Increment vote count for the selected option using FHE operations
        // For each option, check if it matches the selected index and increment if true
        for (uint i = 0; i < proposal.options.length; i++) {
            ebool isSelected = FHE.eq(optionIndex, FHE.asEuint64(uint64(i)));
            euint64 increment = FHE.select(isSelected, FHE.asEuint64(uint64(1)), FHE.asEuint64(uint64(0)));
            _optionVotes[proposalId][i] = FHE.add(_optionVotes[proposalId][i], increment);
            FHE.allowThis(_optionVotes[proposalId][i]);
        }
        
        _hasVoted[proposalId][msg.sender] = true;
        proposal.totalVoters++;
        _userVotes[msg.sender].push(proposalId);
        
        emit VoteCasted(proposalId, msg.sender);
    }
    
    /// @notice Vote for multiple options (Multiple choice voting)
    /// @param proposalId The proposal ID
    /// @param encryptedOptions Array of encrypted boolean values (1 = vote, 0 = no vote)
    /// @param inputProof Input proof for encrypted data
    function voteMultiple(
        uint256 proposalId,
        externalEuint64[] calldata encryptedOptions,
        bytes calldata inputProof
    ) external proposalExists(proposalId) {
        Proposal storage proposal = _proposals[proposalId];
        
        require(proposal.status == ProposalStatus.Active, "Voting not active");
        require(block.timestamp <= proposal.endTime, "Voting ended");
        require(!_hasVoted[proposalId][msg.sender], "Already voted");
        require(proposal.voteType == VoteType.Multiple, "Wrong vote type");
        require(encryptedOptions.length == proposal.options.length, "Invalid options count");
        
        // Process each option
        for (uint i = 0; i < encryptedOptions.length; i++) {
            euint64 vote = FHE.fromExternal(encryptedOptions[i], inputProof);
            FHE.allowThis(vote); // Allow the contract to use the imported vote
            _optionVotes[proposalId][i] = FHE.add(_optionVotes[proposalId][i], vote);
            FHE.allowThis(_optionVotes[proposalId][i]);
        }
        
        _hasVoted[proposalId][msg.sender] = true;
        proposal.totalVoters++;
        _userVotes[msg.sender].push(proposalId);
        
        emit VoteCasted(proposalId, msg.sender);
    }
    
    /// @notice End voting early (only if allowed and creator)
    /// @param proposalId The proposal ID
    function endVoting(uint256 proposalId) 
        external 
        proposalExists(proposalId) 
        onlyCreator(proposalId) 
    {
        Proposal storage proposal = _proposals[proposalId];
        
        require(proposal.status == ProposalStatus.Active, "Voting not active");
        require(proposal.allowEarlyEnd, "Early end not allowed");
        
        proposal.status = ProposalStatus.Ended;
        
        emit VotingEnded(proposalId, proposal.totalVoters);
    }
    
    /// @notice Reveal voting results (authorize decryption)
    /// @param proposalId The proposal ID
    function revealResults(uint256 proposalId) 
        external 
        proposalExists(proposalId) 
        onlyCreator(proposalId) 
    {
        Proposal storage proposal = _proposals[proposalId];
        
        require(!proposal.revealed, "Already revealed");
        require(
            block.timestamp > proposal.endTime || 
            proposal.status == ProposalStatus.Ended || 
            proposal.status == ProposalStatus.Decrypted,
            "Voting not ended"
        );
        
        // Authorize creator to decrypt all option vote counts
        for (uint i = 0; i < proposal.options.length; i++) {
            FHE.allow(_optionVotes[proposalId][i], msg.sender);
        }
        
        proposal.revealed = true;
        proposal.status = ProposalStatus.Decrypted;
        
        emit ResultsRevealed(proposalId);
    }
    
    //////////////////////////////////////////////////////////////////////////////
    // VIEW FUNCTIONS
    //////////////////////////////////////////////////////////////////////////////
    
    /// @notice Get proposal info
    /// @param proposalId The proposal ID
    /// @return id Proposal ID
    /// @return creator Creator address
    /// @return title Proposal title
    /// @return description Proposal description
    /// @return options Array of option strings
    /// @return createTime Creation timestamp
    /// @return endTime End timestamp
    /// @return voteType Vote type (Single/Multiple)
    /// @return status Proposal status
    /// @return revealed Whether results are revealed
    /// @return totalVoters Total number of voters
    /// @return minParticipants Minimum participants required
    /// @return allowEarlyEnd Whether early ending is allowed
    function getProposal(uint256 proposalId) 
        external 
        view 
        proposalExists(proposalId) 
        returns (
            uint256 id,
            address creator,
            string memory title,
            string memory description,
            string[] memory options,
            uint256 createTime,
            uint256 endTime,
            VoteType voteType,
            ProposalStatus status,
            bool revealed,
            uint256 totalVoters,
            uint256 minParticipants,
            bool allowEarlyEnd
        ) 
    {
        Proposal storage proposal = _proposals[proposalId];
        return (
            proposal.id,
            proposal.creator,
            proposal.title,
            proposal.description,
            proposal.options,
            proposal.createTime,
            proposal.endTime,
            proposal.voteType,
            proposal.status,
            proposal.revealed,
            proposal.totalVoters,
            proposal.minParticipants,
            proposal.allowEarlyEnd
        );
    }
    
    /// @notice Get encrypted vote handles for decryption
    /// @param proposalId The proposal ID
    /// @return Array of encrypted vote count handles
    function getOptionHandles(uint256 proposalId) 
        external 
        view 
        proposalExists(proposalId) 
        returns (euint64[] memory) 
    {
        Proposal storage proposal = _proposals[proposalId];
        euint64[] memory handles = new euint64[](proposal.options.length);
        
        for (uint i = 0; i < proposal.options.length; i++) {
            handles[i] = _optionVotes[proposalId][i];
        }
        
        return handles;
    }
    
    /// @notice Get user's encrypted vote choice for a proposal (single choice only)
    /// @param proposalId The proposal ID
    /// @param voter The voter address
    /// @return Encrypted vote choice handle
    function getUserVoteChoice(uint256 proposalId, address voter) 
        external 
        view 
        proposalExists(proposalId) 
        returns (euint64) 
    {
        require(_hasVoted[proposalId][voter], "User has not voted");
        return _userVoteChoice[proposalId][voter];
    }
    
    /// @notice Check if an address has voted on a proposal
    /// @param proposalId The proposal ID
    /// @param voter The voter address
    /// @return true if voted, false otherwise
    function hasVoted(uint256 proposalId, address voter) 
        external 
        view 
        proposalExists(proposalId) 
        returns (bool) 
    {
        return _hasVoted[proposalId][voter];
    }
    
    /// @notice Get proposals created by a user
    /// @param user The user address
    /// @return Array of proposal IDs
    function getUserProposals(address user) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return _userProposals[user];
    }
    
    /// @notice Get proposals voted by a user
    /// @param user The user address
    /// @return Array of proposal IDs
    function getUserVotes(address user) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return _userVotes[user];
    }
    
    /// @notice Get total number of proposals
    /// @return Total proposal count
    function getProposalCount() external view returns (uint256) {
        return _proposalCount;
    }
    
    /// @notice Get all proposals (paginated)
    /// @param offset Starting index
    /// @param limit Maximum number of proposals to return
    /// @return Array of proposal IDs
    function getAllProposals(uint256 offset, uint256 limit) 
        external 
        view 
        returns (uint256[] memory) 
    {
        require(offset < _proposalCount, "Offset out of bounds");
        
        uint256 end = offset + limit;
        if (end > _proposalCount) {
            end = _proposalCount;
        }
        
        uint256 length = end - offset;
        uint256[] memory proposals = new uint256[](length);
        
        for (uint256 i = 0; i < length; i++) {
            proposals[i] = offset + i;
        }
        
        return proposals;
    }
}

