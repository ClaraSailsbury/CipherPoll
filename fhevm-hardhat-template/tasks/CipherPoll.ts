import { task } from "hardhat/config";
import type { TaskArguments } from "hardhat/types";
import { createMockInstance } from "@fhevm/mock-utils";
import type { FhevmInstance } from "fhevmjs";

task("cipherPoll:createProposal", "Create a new proposal")
  .addParam("title", "Proposal title")
  .addParam("description", "Proposal description")
  .addParam("options", "Comma-separated options")
  .addOptionalParam("duration", "Duration in seconds", "604800") // 7 days default
  .addOptionalParam("votetype", "Vote type (0=Single, 1=Multiple)", "0")
  .setAction(async function (taskArguments: TaskArguments, { ethers }) {
    const { title, description, options, duration, votetype } = taskArguments;

    const signers = await ethers.getSigners();
    const cipherPoll = await ethers.getContract("CipherPoll");

    const optionsArray = options.split(",").map((o: string) => o.trim());

    console.log(`\n📝 Creating proposal: "${title}"`);
    console.log(`Options: ${optionsArray.join(", ")}`);
    console.log(`Duration: ${duration}s (${parseInt(duration) / 86400} days)`);
    console.log(`Vote Type: ${votetype === "0" ? "Single Choice" : "Multiple Choice"}`);

    const tx = await cipherPoll.createProposal(
      title,
      description,
      optionsArray,
      parseInt(duration),
      parseInt(votetype),
      0, // minParticipants
      false // allowEarlyEnd
    );

    const receipt = await tx.wait();
    const event = receipt.logs.find((log: any) => {
      try {
        return cipherPoll.interface.parseLog(log)?.name === "ProposalCreated";
      } catch {
        return false;
      }
    });

    if (event) {
      const parsedLog = cipherPoll.interface.parseLog(event);
      const proposalId = parsedLog?.args[0];
      console.log(`✅ Proposal created with ID: ${proposalId}`);
      console.log(`Transaction: ${receipt.hash}`);
    }
  });

task("cipherPoll:vote", "Vote on a proposal")
  .addParam("proposalid", "Proposal ID")
  .addParam("option", "Option index to vote for (0-based)")
  .setAction(async function (taskArguments: TaskArguments, { ethers }) {
    const { proposalid, option } = taskArguments;

    const signers = await ethers.getSigners();
    const signer = signers[0];
    const cipherPoll = await ethers.getContract("CipherPoll");
    const contractAddress = await cipherPoll.getAddress();

    // Check if already voted
    const hasVoted = await cipherPoll.hasVoted(parseInt(proposalid), signer.address);
    if (hasVoted) {
      console.log("❌ You have already voted on this proposal");
      return;
    }

    console.log(`\n🗳️ Casting vote on proposal ${proposalid}`);
    console.log(`Selected option: ${option}`);

    // Create FHEVM instance
    const instance: FhevmInstance = await createMockInstance();

    // Encrypt the vote
    const input = instance.createEncryptedInput(contractAddress, signer.address);
    input.add64(parseInt(option));
    const encryptedOption = await input.encrypt();

    console.log("⚡ Encrypting vote...");

    const tx = await cipherPoll.voteSingle(
      parseInt(proposalid),
      encryptedOption.handles[0],
      encryptedOption.inputProof
    );

    const receipt = await tx.wait();
    console.log(`✅ Vote cast successfully!`);
    console.log(`Transaction: ${receipt.hash}`);
  });

task("cipherPoll:getProposal", "Get proposal details")
  .addParam("proposalid", "Proposal ID")
  .setAction(async function (taskArguments: TaskArguments, { ethers }) {
    const { proposalid } = taskArguments;

    const cipherPoll = await ethers.getContract("CipherPoll");

    const proposal = await cipherPoll.getProposal(parseInt(proposalid));

    console.log(`\n📊 Proposal #${proposalid}`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`Title: ${proposal.title}`);
    console.log(`Description: ${proposal.description}`);
    console.log(`Creator: ${proposal.creator}`);
    console.log(`\nOptions:`);
    proposal.options.forEach((option: string, index: number) => {
      console.log(`  ${index}: ${option}`);
    });
    console.log(`\nVote Type: ${proposal.voteType === 0 ? "Single Choice" : "Multiple Choice"}`);
    console.log(`Status: ${["Active", "Ended", "Decrypted"][proposal.status]}`);
    console.log(`Total Voters: ${proposal.totalVoters}`);
    console.log(`Revealed: ${proposal.revealed ? "Yes" : "No"}`);
    console.log(`Create Time: ${new Date(Number(proposal.createTime) * 1000).toLocaleString()}`);
    console.log(`End Time: ${new Date(Number(proposal.endTime) * 1000).toLocaleString()}`);
  });

task("cipherPoll:listProposals", "List all proposals")
  .addOptionalParam("offset", "Starting index", "0")
  .addOptionalParam("limit", "Number of proposals", "10")
  .setAction(async function (taskArguments: TaskArguments, { ethers }) {
    const { offset, limit } = taskArguments;

    const cipherPoll = await ethers.getContract("CipherPoll");

    const count = await cipherPoll.getProposalCount();
    console.log(`\n📚 Total Proposals: ${count}`);

    if (count === 0n) {
      console.log("No proposals yet");
      return;
    }

    const proposals = await cipherPoll.getAllProposals(parseInt(offset), parseInt(limit));

    console.log(`\nShowing ${proposals.length} proposals (offset: ${offset})`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

    for (const id of proposals) {
      const proposal = await cipherPoll.getProposal(id);
      const status = ["🟢 Active", "🟡 Ended", "🟢 Decrypted"][proposal.status];
      console.log(`\n#${id}: ${proposal.title}`);
      console.log(`   Status: ${status} | Voters: ${proposal.totalVoters} | Options: ${proposal.options.length}`);
    }
  });

task("cipherPoll:revealResults", "Reveal proposal results")
  .addParam("proposalid", "Proposal ID")
  .setAction(async function (taskArguments: TaskArguments, { ethers }) {
    const { proposalid } = taskArguments;

    const cipherPoll = await ethers.getContract("CipherPoll");
    const signers = await ethers.getSigners();
    const signer = signers[0];

    const proposal = await cipherPoll.getProposal(parseInt(proposalid));

    if (proposal.creator.toLowerCase() !== signer.address.toLowerCase()) {
      console.log("❌ Only the creator can reveal results");
      return;
    }

    if (proposal.revealed) {
      console.log("⚠️ Results already revealed");
      return;
    }

    console.log(`\n🔓 Revealing results for proposal ${proposalid}`);

    const tx = await cipherPoll.revealResults(parseInt(proposalid));
    const receipt = await tx.wait();

    console.log(`✅ Results revealed successfully!`);
    console.log(`Transaction: ${receipt.hash}`);
    console.log(`\n💡 Use your frontend to decrypt the results with userDecrypt()`);
  });

task("cipherPoll:myProposals", "List my proposals")
  .setAction(async function (taskArguments: TaskArguments, { ethers }) {
    const signers = await ethers.getSigners();
    const signer = signers[0];
    const cipherPoll = await ethers.getContract("CipherPoll");

    const proposalIds = await cipherPoll.getUserProposals(signer.address);

    console.log(`\n📝 My Proposals (${signer.address})`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

    if (proposalIds.length === 0) {
      console.log("No proposals created yet");
      return;
    }

    for (const id of proposalIds) {
      const proposal = await cipherPoll.getProposal(id);
      const status = ["🟢 Active", "🟡 Ended", "🟢 Decrypted"][proposal.status];
      console.log(`\n#${id}: ${proposal.title}`);
      console.log(`   Status: ${status} | Voters: ${proposal.totalVoters}`);
    }
  });

task("cipherPoll:myVotes", "List my votes")
  .setAction(async function (taskArguments: TaskArguments, { ethers }) {
    const signers = await ethers.getSigners();
    const signer = signers[0];
    const cipherPoll = await ethers.getContract("CipherPoll");

    const proposalIds = await cipherPoll.getUserVotes(signer.address);

    console.log(`\n🗳️ My Votes (${signer.address})`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

    if (proposalIds.length === 0) {
      console.log("No votes cast yet");
      return;
    }

    for (const id of proposalIds) {
      const proposal = await cipherPoll.getProposal(id);
      const status = ["🟢 Active", "🟡 Ended", "🟢 Decrypted"][proposal.status];
      console.log(`\n#${id}: ${proposal.title}`);
      console.log(`   Status: ${status} | Revealed: ${proposal.revealed ? "Yes" : "No"}`);
    }
  });

