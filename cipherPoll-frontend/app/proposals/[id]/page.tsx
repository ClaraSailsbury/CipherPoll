"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useMetaMask } from "@/hooks/metamask/useMetaMask";
import { useCipherPoll, type ProposalData } from "@/hooks/useCipherPoll";

export default function ProposalDetailPage() {
  const params = useParams();
  const router = useRouter();
  const proposalId = Number(params.id);

  const { account, signer, chainId, isConnected } = useMetaMask();
  const {
    getProposal,
    hasVoted,
    voteSingle,
    voteMultiple,
    revealResults,
    getDecryptedResults,
    loading,
  } = useCipherPoll(signer, chainId);

  const [proposal, setProposal] = useState<ProposalData | null>(null);
  const [voted, setVoted] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedMultiple, setSelectedMultiple] = useState<number[]>([]);
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [decryptedVotes, setDecryptedVotes] = useState<bigint[]>([]);

  useEffect(() => {
    if (!isConnected) return;

    const load = async () => {
      const data = await getProposal(proposalId);
      setProposal(data);

      if (data && account) {
        const hasVotedResult = await hasVoted(proposalId, account);
        setVoted(hasVotedResult);
      }
    };

    load();
    // Refresh every 10 seconds to update status
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, [proposalId, isConnected, account, getProposal, hasVoted]);

  // Update countdown timer
  useEffect(() => {
    if (!proposal) return;

    const updateTimer = () => {
      const now = Math.floor(Date.now() / 1000);
      const endTime = Number(proposal.endTime);
      const remaining = endTime - now;

      if (remaining <= 0) {
        setTimeRemaining("Ended");
      } else if (remaining < 60) {
        setTimeRemaining(`${remaining}s`);
      } else if (remaining < 3600) {
        setTimeRemaining(`${Math.floor(remaining / 60)}m ${remaining % 60}s`);
      } else if (remaining < 86400) {
        setTimeRemaining(`${Math.floor(remaining / 3600)}h ${Math.floor((remaining % 3600) / 60)}m`);
      } else {
        setTimeRemaining(`${Math.floor(remaining / 86400)}d ${Math.floor((remaining % 86400) / 3600)}h`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [proposal]);

  const handleVote = async () => {
    if (!proposal) return;

    try {
      if (proposal.voteType === 0) {
        // Single choice
        if (selectedOption === null) {
          alert("Please select an option");
          return;
        }
        await voteSingle(proposalId, selectedOption);
      } else {
        // Multiple choice
        if (selectedMultiple.length === 0) {
          alert("Please select at least one option");
          return;
        }
        const votes = proposal.options.map((_, i) =>
          selectedMultiple.includes(i) ? 1 : 0
        );
        await voteMultiple(proposalId, votes);
      }

      setVoted(true);
      alert("Vote submitted successfully!");
      router.refresh();
    } catch (err) {
      console.error(err);
      alert("Failed to vote");
    }
  };

  const handleReveal = async () => {
    if (!proposal || !account) return;

    if (proposal.creator.toLowerCase() !== account.toLowerCase()) {
      alert("Only the creator can reveal results");
      return;
    }

    try {
      await revealResults(proposalId);
      alert("✅ Results revealed successfully!\n\nClick 'Load Decrypted Results' to see the votes.");
      // Reload proposal to update status
      const data = await getProposal(proposalId);
      setProposal(data);
    } catch (err) {
      console.error(err);
      alert("Failed to reveal results");
    }
  };

  const handleLoadResults = async () => {
    if (!proposal) return;

    try {
      const votes = await getDecryptedResults(proposalId);
      setDecryptedVotes(votes);
      alert("✅ Results loaded successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to load decrypted results. Make sure results have been revealed first.");
    }
  };

  const toggleMultipleOption = (index: number) => {
    setSelectedMultiple((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen p-8 flex items-center justify-center">
        <div className="cipher-card text-center">
          <h2 className="text-2xl mb-4">Connect Wallet</h2>
          <p className="text-gray-400">Please connect your wallet to view proposals</p>
        </div>
      </div>
    );
  }

  if (!proposal) {
    return (
      <div className="min-h-screen p-8 flex items-center justify-center">
        <div className="text-gray-400">Loading proposal...</div>
      </div>
    );
  }

  // Check if voting period is active based on time
  const now = Math.floor(Date.now() / 1000);
  const isVotingPeriodActive = now < Number(proposal.endTime);
  
  const isActive = proposal.status === 0;
  const isEnded = proposal.status === 1;
  const isDecrypted = proposal.status === 2;
  const isCreator = account && proposal.creator.toLowerCase() === account.toLowerCase();

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <Link href="/proposals" className="text-blue-400 hover:underline">
            ← Back to All Proposals
          </Link>
        </div>

        <div className="cipher-card mb-6">
          <div className="flex justify-between items-start mb-4">
            <h1 className="text-3xl font-bold">{proposal.title}</h1>
            <div className="text-right">
              {isVotingPeriodActive && <span className="text-blue-400 font-semibold">🟢 Voting Active</span>}
              {!isVotingPeriodActive && !isDecrypted && <span className="text-orange-400">🟡 Voting Ended</span>}
              {isDecrypted && <span className="text-green-400">🟢 Results Decrypted</span>}
            </div>
          </div>

          <p className="text-gray-300 mb-6 whitespace-pre-wrap">{proposal.description}</p>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-400">Creator:</span> {proposal.creator.slice(0, 6)}...{proposal.creator.slice(-4)}
            </div>
            <div>
              <span className="text-gray-400">Total Voters:</span> {proposal.totalVoters.toString()}
            </div>
            <div>
              <span className="text-gray-400">Vote Type:</span> {proposal.voteType === 0 ? "Single Choice" : "Multiple Choice"}
            </div>
            <div>
              <span className="text-gray-400">End Time:</span> {new Date(Number(proposal.endTime) * 1000).toLocaleString()}
            </div>
            <div className="col-span-2">
              <span className="text-gray-400">Time Remaining:</span>{" "}
              <span className={timeRemaining === "Ended" ? "text-orange-400 font-semibold" : "text-blue-400 font-semibold"}>
                {timeRemaining === "Ended" ? "⏱️ Voting Ended" : `⏱️ ${timeRemaining}`}
              </span>
            </div>
          </div>
        </div>

        {/* Options */}
        <div className="cipher-card">
          <h2 className="text-2xl font-bold mb-4">
            Options
            {proposal.voteType === 0 && <span className="text-sm text-gray-400 ml-2">(Select one)</span>}
            {proposal.voteType === 1 && <span className="text-sm text-gray-400 ml-2">(Select multiple)</span>}
          </h2>

          {isVotingPeriodActive && !voted ? (
            <div className="space-y-3 mb-6">
              {proposal.options.map((option, index) => (
                <label
                  key={index}
                  className="flex items-center gap-3 p-4 bg-cipher-bg rounded-lg cursor-pointer hover:border-blue-500 hover:shadow-lg border-2 border-transparent transition-all"
                >
                  {proposal.voteType === 0 ? (
                    <input
                      type="radio"
                      name="vote"
                      checked={selectedOption === index}
                      onChange={() => setSelectedOption(index)}
                      className="w-5 h-5 accent-blue-500"
                    />
                  ) : (
                    <input
                      type="checkbox"
                      checked={selectedMultiple.includes(index)}
                      onChange={() => toggleMultipleOption(index)}
                      className="w-5 h-5 accent-blue-500"
                    />
                  )}
                  <span className="text-lg">{option}</span>
                </label>
              ))}
            </div>
          ) : (
            <div className="space-y-2 mb-6">
              {proposal.options.map((option, index) => (
                <div key={index} className="p-4 bg-cipher-bg rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold">{option}</span>
                    {isDecrypted && decryptedVotes.length > 0 ? (
                      <div className="flex items-center gap-4">
                        <span className="text-green-400 font-bold text-xl">
                          {decryptedVotes[index]?.toString() || "0"} votes
                        </span>
                        <div className="w-32 bg-gray-700 rounded-full h-3">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-cyan-500 h-3 rounded-full transition-all"
                            style={{
                              width: `${
                                decryptedVotes.length > 0
                                  ? (Number(decryptedVotes[index] || 0n) /
                                      Math.max(
                                        1,
                                        decryptedVotes.reduce(
                                          (sum, v) => sum + Number(v || 0n),
                                          0
                                        )
                                      )) *
                                    100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ) : isDecrypted ? (
                      <span className="text-orange-400">🔓 Click "Load Results" below</span>
                    ) : (
                      <span className="text-gray-500">🔒 Encrypted</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          {isVotingPeriodActive && !voted && (
            <button
              onClick={handleVote}
              disabled={loading}
              className="cipher-button w-full bg-blue-600 hover:bg-blue-700 text-lg py-4"
            >
              {loading ? "🔐 Encrypting & Submitting..." : "📝 Submit Encrypted Vote"}
            </button>
          )}

          {isVotingPeriodActive && voted && (
            <div className="text-center py-6 border-2 border-green-500 rounded-lg bg-green-500/10">
              <div className="text-green-400 text-lg font-semibold">✓ Vote Submitted Successfully</div>
              <div className="text-gray-400 text-sm mt-2">Your vote is encrypted on-chain</div>
            </div>
          )}

          {!isVotingPeriodActive && !voted && (
            <div className="text-center py-6 border-2 border-orange-500 rounded-lg bg-orange-500/10">
              <div className="text-orange-400 text-lg font-semibold">Voting Period Ended</div>
              <div className="text-gray-400 text-sm mt-2">This proposal is no longer accepting votes</div>
            </div>
          )}

          {!isVotingPeriodActive && voted && (
            <div className="text-center py-6 border-2 border-green-500 rounded-lg bg-green-500/10">
              <div className="text-green-400 text-lg font-semibold">✓ You Voted on This Proposal</div>
              <div className="text-gray-400 text-sm mt-2">Waiting for results to be revealed</div>
            </div>
          )}

          {isCreator && !isVotingPeriodActive && !proposal.revealed && (
            <button
              onClick={handleReveal}
              disabled={loading}
              className="cipher-button w-full mt-4 bg-green-600 hover:bg-green-700"
            >
              {loading ? "🔓 Revealing..." : "🔓 Reveal Results (Creator Only)"}
            </button>
          )}

          {proposal.revealed && (
            <>
              <div className="text-center py-6 border-2 border-green-500 rounded-lg bg-green-500/10 mt-4">
                <div className="text-green-400 text-lg font-semibold">✓ Results Revealed</div>
                <div className="text-gray-400 text-sm mt-2">Encrypted votes have been decrypted</div>
              </div>
              
              {decryptedVotes.length === 0 && (
                <button
                  onClick={handleLoadResults}
                  disabled={loading}
                  className="cipher-button w-full mt-4 bg-cyan-600 hover:bg-cyan-700"
                >
                  {loading ? "📊 Loading..." : "📊 Load Decrypted Results"}
                </button>
              )}

              {decryptedVotes.length > 0 && (
                <div className="mt-4 p-4 bg-green-900/20 border border-green-500 rounded-lg">
                  <h3 className="font-semibold text-green-400 mb-2">📊 Voting Statistics</h3>
                  <div className="text-sm text-gray-300">
                    <div>Total Votes Cast: <span className="text-green-400 font-semibold">
                      {decryptedVotes.reduce((sum, v) => sum + Number(v || 0n), 0)}
                    </span></div>
                    <div>Total Voters: <span className="text-green-400 font-semibold">
                      {proposal.totalVoters.toString()}
                    </span></div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

