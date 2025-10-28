"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useMetaMask } from "@/hooks/metamask/useMetaMask";
import { useCipherPoll, type ProposalData } from "@/hooks/useCipherPoll";

function HomePage() {
  const { account, chainId, signer, isConnected, connect, disconnect } = useMetaMask();
  const { getAllProposals, getProposal, getProposalCount } = useCipherPoll(signer, chainId);

  const [proposals, setProposals] = useState<ProposalData[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isConnected) return;

    const loadProposals = async () => {
      setLoading(true);
      try {
        const count = await getProposalCount();
        setTotalCount(count);

        // Only fetch proposals if there are any
        if (count > 0) {
          const ids = await getAllProposals(0, 20);
          const proposalsData = await Promise.all(
            ids.map(async (id) => await getProposal(id))
          );
          setProposals(proposalsData.filter((p) => p !== null) as ProposalData[]);
        } else {
          setProposals([]);
        }
      } catch (err) {
        console.error("Failed to load proposals:", err);
      } finally {
        setLoading(false);
      }
    };

    loadProposals();
  }, [isConnected, getAllProposals, getProposal, getProposalCount]);

  const getStatusColor = (status: number) => {
    if (status === 0) return "text-blue-400"; // Active
    if (status === 1) return "text-orange-400"; // Ended
    return "text-green-400"; // Decrypted
  };

  const getStatusText = (status: number) => {
    if (status === 0) return "🟢 Active";
    if (status === 1) return "🟡 Ended";
    return "🟢 Decrypted";
  };

  const isVotingActive = (proposal: ProposalData) => {
    const now = Math.floor(Date.now() / 1000);
    return now < Number(proposal.endTime);
  };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        {!isConnected ? (
          <div className="cipher-card text-center py-16">
            <h2 className="text-2xl mb-4">Connect Your Wallet</h2>
            <p className="text-gray-400 mb-6">
              Please connect your wallet to browse and vote on proposals
            </p>
            <button onClick={connect} className="cipher-button">
              Connect Wallet
            </button>
          </div>
        ) : (
          <>

            {/* Proposals List */}
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">
                  All Proposals ({totalCount})
                </h2>
                <Link href="/create" className="cipher-button">
                  ✨ New Proposal
                </Link>
              </div>

              {loading ? (
                <div className="text-center py-12 text-gray-400">
                  Loading proposals...
                </div>
              ) : proposals.length === 0 ? (
                <div className="cipher-card text-center py-12">
                  <p className="text-gray-400">No proposals yet</p>
                  <Link href="/create" className="cipher-button inline-block mt-4">
                    Create the First Proposal
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4">
                  {proposals.map((proposal) => (
                    <div
                      key={proposal.id.toString()}
                      className="cipher-card hover:border-blue-500 transition-colors"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="text-xl font-bold">{proposal.title}</h3>
                        <span className={getStatusColor(proposal.status)}>
                          {getStatusText(proposal.status)}
                        </span>
                      </div>
                      <p className="text-gray-400 mb-4 line-clamp-2">
                        {proposal.description}
                      </p>
                      <div className="flex justify-between items-center gap-4">
                        <div className="flex gap-4 text-sm text-gray-500 flex-wrap">
                          <span>👥 {proposal.totalVoters.toString()} voters</span>
                          <span>📝 {proposal.options.length} options</span>
                          <span>
                            {proposal.voteType === 0 ? "Single Choice" : "Multiple Choice"}
                          </span>
                        </div>
                        <div className="flex gap-2 flex-shrink-0">
                          {isVotingActive(proposal) && (
                            <Link
                              href={`/proposals/${proposal.id}`}
                              className="cipher-button text-sm px-4 py-2 bg-blue-600 hover:bg-blue-700"
                            >
                              📝 Vote Now
                            </Link>
                          )}
                          <Link
                            href={`/proposals/${proposal.id}`}
                            className="cipher-button text-sm px-4 py-2 bg-gray-700 hover:bg-gray-600"
                          >
                            👁️ View
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function ProposalsPage() {
  return <HomePage />;
}

