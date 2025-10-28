import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { CipherPoll } from "../types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("CipherPoll", function () {
  let cipherPoll: CipherPoll;
  let contractAddress: string;
  let owner: HardhatEthersSigner;
  let voter1: HardhatEthersSigner;
  let voter2: HardhatEthersSigner;
  let voter3: HardhatEthersSigner;

  before(async function () {
    const signers = await ethers.getSigners();
    owner = signers[0];
    voter1 = signers[1];
    voter2 = signers[2];
    voter3 = signers[3];
  });

  beforeEach(async function () {
    // Check whether the tests are running against an FHEVM mock environment
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    const CipherPollFactory = await ethers.getContractFactory("CipherPoll");
    cipherPoll = await CipherPollFactory.deploy();
    await cipherPoll.waitForDeployment();
    contractAddress = await cipherPoll.getAddress();
  });

  describe("Deployment", function () {
    it("Should deploy successfully", async function () {
      const address = await cipherPoll.getAddress();
      expect(address).to.not.equal(ethers.ZeroAddress);
    });

    it("Should have zero proposals initially", async function () {
      const count = await cipherPoll.getProposalCount();
      expect(count).to.equal(0);
    });
  });

  describe("Proposal Creation", function () {
    it("Should create a single choice proposal", async function () {
      const title = "Best Programming Language?";
      const description = "Vote for your favorite programming language";
      const options = ["JavaScript", "TypeScript", "Python", "Rust"];
      const duration = 7 * 24 * 60 * 60; // 7 days
      const voteType = 0; // Single
      const minParticipants = 0;
      const allowEarlyEnd = false;

      const tx = await cipherPoll.createProposal(
        title,
        description,
        options,
        duration,
        voteType,
        minParticipants,
        allowEarlyEnd
      );

      await expect(tx).to.emit(cipherPoll, "ProposalCreated");

      const proposal = await cipherPoll.getProposal(0);
      expect(proposal.title).to.equal(title);
      expect(proposal.description).to.equal(description);
      expect(proposal.options).to.deep.equal(options);
      expect(proposal.creator).to.equal(owner.address);
      expect(proposal.voteType).to.equal(voteType);
      expect(proposal.status).to.equal(0); // Active
      expect(proposal.revealed).to.equal(false);
      expect(proposal.totalVoters).to.equal(0);
    });

    it("Should create a multiple choice proposal", async function () {
      const title = "Favorite Features";
      const description = "Select all features you like";
      const options = ["Security", "Speed", "Ease of Use", "Documentation"];
      const duration = 3 * 24 * 60 * 60; // 3 days
      const voteType = 1; // Multiple
      const minParticipants = 5;
      const allowEarlyEnd = true;

      await cipherPoll.createProposal(
        title,
        description,
        options,
        duration,
        voteType,
        minParticipants,
        allowEarlyEnd
      );

      const proposal = await cipherPoll.getProposal(0);  // Fix: should be 0 after redeploy
      expect(proposal.title).to.equal(title);
      expect(proposal.voteType).to.equal(voteType);
      expect(proposal.minParticipants).to.equal(minParticipants);
      expect(proposal.allowEarlyEnd).to.equal(true);
    });

    it("Should reject proposal with invalid title length", async function () {
      await expect(
        cipherPoll.createProposal(
          "", // Empty title
          "Description",
          ["Option1", "Option2"],
          3600,
          0,
          0,
          false
        )
      ).to.be.revertedWith("Invalid title length");
    });

    it("Should reject proposal with too few options", async function () {
      await expect(
        cipherPoll.createProposal(
          "Title",
          "Description",
          ["Option1"], // Only one option
          3600,
          0,
          0,
          false
        )
      ).to.be.revertedWith("Must have 2-10 options");
    });

    it("Should reject proposal with duration less than 1 minute", async function () {
      await expect(
        cipherPoll.createProposal(
          "Title",
          "Description",
          ["Option1", "Option2"],
          30, // Less than 1 minute (30 seconds)
          0,
          0,
          false
        )
      ).to.be.revertedWith("Duration must be at least 1 minute");
    });
  });

  describe("Single Choice Voting", function () {
    it("Should allow voter to cast single vote", async function () {
      // Create a test proposal first
      await cipherPoll.createProposal(
        "Test Single Vote",
        "Testing single choice voting",
        ["Option A", "Option B", "Option C"],
        7 * 24 * 60 * 60,
        0, // Single
        0,
        false
      );
      const proposalId = 0;

      // Create encrypted input for option index 1 (Option B)
      const encryptedOption = await fhevm
        .createEncryptedInput(contractAddress, voter1.address)
        .add64(1) // Vote for option index 1
        .encrypt();

      const tx = await cipherPoll.connect(voter1).voteSingle(
        proposalId,
        encryptedOption.handles[0],
        encryptedOption.inputProof
      );

      await expect(tx)
        .to.emit(cipherPoll, "VoteCasted")
        .withArgs(proposalId, voter1.address);

      const hasVoted = await cipherPoll.hasVoted(proposalId, voter1.address);
      expect(hasVoted).to.equal(true);

      const proposal = await cipherPoll.getProposal(proposalId);
      expect(proposal.totalVoters).to.equal(1);
    });

    it("Should allow multiple voters", async function () {
      // Create a test proposal first
      await cipherPoll.createProposal(
        "Test Multiple Voters",
        "Testing multiple voters",
        ["Option A", "Option B", "Option C"],
        7 * 24 * 60 * 60,
        0,
        0,
        false
      );
      const proposalId = 0;

      // Voter 1 votes for option 1
      const encrypted1 = await fhevm
        .createEncryptedInput(contractAddress, voter1.address)
        .add64(1)
        .encrypt();
      await cipherPoll.connect(voter1).voteSingle(
        proposalId,
        encrypted1.handles[0],
        encrypted1.inputProof
      );

      // Voter 2 votes for option 0
      const encrypted2 = await fhevm
        .createEncryptedInput(contractAddress, voter2.address)
        .add64(0)
        .encrypt();
      await cipherPoll.connect(voter2).voteSingle(
        proposalId,
        encrypted2.handles[0],
        encrypted2.inputProof
      );

      // Voter 3 votes for option 2
      const encrypted3 = await fhevm
        .createEncryptedInput(contractAddress, voter3.address)
        .add64(2)
        .encrypt();
      await cipherPoll.connect(voter3).voteSingle(
        proposalId,
        encrypted3.handles[0],
        encrypted3.inputProof
      );

      const proposal = await cipherPoll.getProposal(proposalId);
      expect(proposal.totalVoters).to.equal(3);
    });

    it("Should prevent double voting", async function () {
      // Create a test proposal first
      await cipherPoll.createProposal(
        "Test Double Vote",
        "Testing double voting prevention",
        ["Option A", "Option B"],
        7 * 24 * 60 * 60,
        0,
        0,
        false
      );
      const proposalId = 0;

      // First vote
      const encrypted1 = await fhevm
        .createEncryptedInput(contractAddress, voter1.address)
        .add64(0)
        .encrypt();
      await cipherPoll.connect(voter1).voteSingle(
        proposalId,
        encrypted1.handles[0],
        encrypted1.inputProof
      );

      // Try to vote again
      const encrypted2 = await fhevm
        .createEncryptedInput(contractAddress, voter1.address)
        .add64(1)
        .encrypt();

      await expect(
        cipherPoll.connect(voter1).voteSingle(
          proposalId,
          encrypted2.handles[0],
          encrypted2.inputProof
        )
      ).to.be.revertedWith("Already voted");
    });
  });

  describe("Multiple Choice Voting", function () {
    it("Should allow voter to vote for multiple options", async function () {
      // Create a test proposal first
      await cipherPoll.createProposal(
        "Test Multiple Vote",
        "Testing multiple choice voting",
        ["Feature A", "Feature B", "Feature C", "Feature D"],
        7 * 24 * 60 * 60,
        1, // Multiple
        0,
        false
      );
      const proposalId = 0;

      const encrypted = await fhevm
        .createEncryptedInput(contractAddress, voter1.address)
        // Vote for options 0, 2, and 3 (1 = vote, 0 = no vote)
        .add64(1) // Feature A: Yes
        .add64(0) // Feature B: No
        .add64(1) // Feature C: Yes
        .add64(1) // Feature D: Yes
        .encrypt();

      const tx = await cipherPoll.connect(voter1).voteMultiple(
        proposalId,
        encrypted.handles,
        encrypted.inputProof
      );

      await expect(tx)
        .to.emit(cipherPoll, "VoteCasted")
        .withArgs(proposalId, voter1.address);

      const hasVoted = await cipherPoll.hasVoted(proposalId, voter1.address);
      expect(hasVoted).to.equal(true);
    });

    it("Should reject wrong number of options", async function () {
      // Create a test proposal first
      await cipherPoll.createProposal(
        "Test Wrong Options",
        "Testing wrong number of options",
        ["Feature A", "Feature B", "Feature C", "Feature D"],
        7 * 24 * 60 * 60,
        1,
        0,
        false
      );
      const proposalId = 0;

      const encrypted = await fhevm
        .createEncryptedInput(contractAddress, voter2.address)
        // Only provide 2 options instead of 4
        .add64(1)
        .add64(0)
        .encrypt();

      await expect(
        cipherPoll.connect(voter2).voteMultiple(
          proposalId,
          encrypted.handles,
          encrypted.inputProof
        )
      ).to.be.revertedWith("Invalid options count");
    });
  });

  describe("Proposal Management", function () {
    it("Should allow creator to end voting early", async function () {
      await cipherPoll.createProposal(
        "Test Early End",
        "Testing early ending",
        ["Yes", "No"],
        7 * 24 * 60 * 60,
        0,
        0,
        true // Allow early end
      );
      const proposalId = 0;

      const tx = await cipherPoll.connect(owner).endVoting(proposalId);

      await expect(tx)
        .to.emit(cipherPoll, "VotingEnded")
        .withArgs(proposalId, 0);

      const proposal = await cipherPoll.getProposal(proposalId);
      expect(proposal.status).to.equal(1); // Ended
    });

    it("Should reject non-creator ending voting", async function () {
      await cipherPoll.createProposal(
        "Test Non-Creator",
        "Description",
        ["A", "B"],
        7 * 24 * 60 * 60,
        0,
        0,
        true
      );
      const proposalId = 0;

      await expect(
        cipherPoll.connect(voter1).endVoting(proposalId)
      ).to.be.revertedWith("Only creator");
    });
  });

  describe("Result Revelation", function () {
    it("Should allow creator to reveal results after voting ends", async function () {
      await cipherPoll.createProposal(
        "Test Reveal",
        "Testing result revelation",
        ["Option X", "Option Y", "Option Z"],
        3600, // 1 hour
        0,
        0,
        true
      );
      const proposalId = 0;

      // Cast some votes
      const encrypted = await fhevm
        .createEncryptedInput(contractAddress, voter1.address)
        .add64(0)
        .encrypt();
      await cipherPoll.connect(voter1).voteSingle(
        proposalId,
        encrypted.handles[0],
        encrypted.inputProof
      );

      // End voting early
      await cipherPoll.connect(owner).endVoting(proposalId);

      const tx = await cipherPoll.connect(owner).revealResults(proposalId);

      await expect(tx)
        .to.emit(cipherPoll, "ResultsRevealed")
        .withArgs(proposalId);

      const proposal = await cipherPoll.getProposal(proposalId);
      expect(proposal.revealed).to.equal(true);
      expect(proposal.status).to.equal(2); // Decrypted
    });

    it("Should prevent revealing already revealed results", async function () {
      await cipherPoll.createProposal(
        "Test Already Revealed",
        "Testing",
        ["A", "B"],
        3600,
        0,
        0,
        true
      );
      const proposalId = 0;

      // Cast a vote first so there's something to reveal
      const encrypted = await fhevm
        .createEncryptedInput(contractAddress, voter1.address)
        .add64(0)
        .encrypt();
      await cipherPoll.connect(voter1).voteSingle(proposalId, encrypted.handles[0], encrypted.inputProof);

      // End voting and reveal once
      await cipherPoll.connect(owner).endVoting(proposalId);
      await cipherPoll.connect(owner).revealResults(proposalId);

      // Try to reveal again
      await expect(
        cipherPoll.connect(owner).revealResults(proposalId)
      ).to.be.revertedWith("Already revealed");
    });

    it("Should return encrypted handles for decryption", async function () {
      await cipherPoll.createProposal(
        "Test Handles",
        "Testing",
        ["X", "Y", "Z"],
        3600,
        0,
        0,
        false
      );
      const proposalId = 0;

      const handles = await cipherPoll.getOptionHandles(proposalId);
      expect(handles.length).to.equal(3);
    });
  });

  describe("User Queries", function () {
    it("Should return user proposals", async function () {
      await cipherPoll.createProposal(
        "Query Test",
        "Description",
        ["A", "B"],
        3600,
        0,
        0,
        false
      );

      const proposals = await cipherPoll.getUserProposals(owner.address);
      expect(proposals.length).to.equal(1);
      expect(proposals[0]).to.equal(0);
    });

    it("Should return user votes", async function () {
      await cipherPoll.createProposal(
        "Vote Query Test",
        "Description",
        ["A", "B"],
        3600,
        0,
        0,
        false
      );

      const encrypted = await fhevm
        .createEncryptedInput(contractAddress, voter1.address)
        .add64(0)
        .encrypt();
      await cipherPoll.connect(voter1).voteSingle(0, encrypted.handles[0], encrypted.inputProof);

      const votes = await cipherPoll.getUserVotes(voter1.address);
      expect(votes.length).to.equal(1);
      expect(votes[0]).to.equal(0);
    });

    it("Should return all proposals with pagination", async function () {
      await cipherPoll.createProposal("P1", "D", ["A", "B"], 3600, 0, 0, false);
      await cipherPoll.createProposal("P2", "D", ["A", "B"], 3600, 0, 0, false);

      const proposals = await cipherPoll.getAllProposals(0, 5);
      expect(proposals.length).to.equal(2);
    });

    it("Should return total proposal count", async function () {
      await cipherPoll.createProposal("Test", "D", ["A", "B"], 3600, 0, 0, false);

      const count = await cipherPoll.getProposalCount();
      expect(count).to.equal(1);
    });
  });
});

