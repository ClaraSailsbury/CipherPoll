"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useMetaMask } from "@/hooks/metamask/useMetaMask";
import { useCipherPoll, type ProposalData } from "@/hooks/useCipherPoll";

type ProposalWithVote = ProposalData & {
  myVoteOption?: bigint | null;
  isDecrypting?: boolean;
};

export default function MyVotesPage() {
  const { account, signer, chainId, isConnected } = useMetaMask();
  const { getProposal, contract, getUserVoteChoice } = useCipherPoll(signer, chainId);

  const [proposals, setProposals] = useState<ProposalWithVote[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isConnected || !account || !contract) return;

    const load = async () => {
      setLoading(true);
      try {
        const ids = await contract.getUserVotes(account);
        const proposalsData = await Promise.all(
          ids.map(async (id: bigint) => await getProposal(Number(id)))
        );
        setProposals(proposalsData.filter((p) => p !== null) as ProposalWithVote[]);
      } catch (err) {
        console.error("Failed to load votes:", err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [isConnected, account, contract, getProposal]);

  const handleDecryptVote = async (proposalId: bigint, index: number) => {
    if (!account) return;

    // Set loading state
    setProposals(prev => prev.map((p, i) => 
      i === index ? { ...p, isDecrypting: true } : p
    ));

    try {
      const voteChoice = await getUserVoteChoice(Number(proposalId), account);
      
      // Update proposal with decrypted vote
      setProposals(prev => prev.map((p, i) => 
        i === index ? { ...p, myVoteOption: voteChoice, isDecrypting: false } : p
      ));
    } catch (err) {
      console.error("Failed to decrypt vote:", err);
      alert("Failed to decrypt your vote. Make sure you have voted on this proposal.");
      
      setProposals(prev => prev.map((p, i) => 
        i === index ? { ...p, isDecrypting: false } : p
      ));
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen p-8 flex items-center justify-center">
        <div className="cipher-card text-center">
          <h2 className="text-2xl mb-4">Connect Wallet</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">My Votes</h1>

        {loading ? (
          <div className="text-center text-gray-400">Loading...</div>
        ) : proposals.length === 0 ? (
          <div className="cipher-card text-center py-12">
            <p className="text-gray-400">You haven't voted on any proposals yet</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {proposals.map((proposal, index) => (
              <div
                key={proposal.id.toString()}
                className="cipher-card"
              >
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-xl font-bold">{proposal.title}</h3>
                  <span className={proposal.status === 0 ? "text-blue-400" : proposal.status === 1 ? "text-orange-400" : "text-green-400"}>
                    {proposal.status === 0 ? "🟢 Active" : proposal.status === 1 ? "🟡 Ended" : "🟢 Decrypted"}
                  </span>
                </div>

                <div className="mb-3">
                  {proposal.myVoteOption !== undefined && proposal.myVoteOption !== null ? (
                    <div className="p-3 bg-green-900/20 border border-green-500 rounded-lg">
                      <div className="text-green-400 font-semibold mb-1">✓ Your Vote:</div>
                      <div className="text-lg">
                        {proposal.voteType === 0 ? (
                          <>📝 {proposal.options[Number(proposal.myVoteOption)]}</>
                        ) : (
                          <div className="text-sm text-gray-400">Multiple choice (view in proposal details)</div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleDecryptVote(proposal.id, index)}
                      disabled={proposal.isDecrypting}
                      className="cipher-button text-sm px-4 py-2 bg-cyan-600 hover:bg-cyan-700"
                    >
                      {proposal.isDecrypting ? "🔓 Decrypting..." : "🔓 Reveal My Vote"}
                    </button>
                  )}
                </div>

                <div className="flex gap-4 text-sm text-gray-500 mb-3">
                  <span>✓ You voted on this proposal</span>
                  <span>📝 {proposal.options.length} options</span>
                  <span>🔒 Results Revealed: {proposal.revealed ? "Yes" : "No"}</span>
                </div>

                <Link
                  href={`/proposals/${proposal.id}`}
                  className="text-blue-400 hover:underline text-sm"
                >
                  → View Proposal Details
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

