"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useMetaMask } from "@/hooks/metamask/useMetaMask";
import { useCipherPoll, type ProposalData } from "@/hooks/useCipherPoll";

export default function MyProposalsPage() {
  const { account, signer, chainId, isConnected } = useMetaMask();
  const { getProposal, contract } = useCipherPoll(signer, chainId);

  const [proposals, setProposals] = useState<ProposalData[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isConnected || !account || !contract) return;

    const load = async () => {
      setLoading(true);
      try {
        const ids = await contract.getUserProposals(account);
        const proposalsData = await Promise.all(
          ids.map(async (id: bigint) => await getProposal(Number(id)))
        );
        setProposals(proposalsData.filter((p) => p !== null) as ProposalData[]);
      } catch (err) {
        console.error("Failed to load proposals:", err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [isConnected, account, contract, getProposal]);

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
        <h1 className="text-3xl font-bold mb-8">My Proposals</h1>

        {loading ? (
          <div className="text-center text-gray-400">Loading...</div>
        ) : proposals.length === 0 ? (
          <div className="cipher-card text-center py-12">
            <p className="text-gray-400 mb-4">You haven't created any proposals yet</p>
            <Link href="/create" className="cipher-button inline-block">
              Create Proposal
            </Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {proposals.map((proposal) => (
              <Link
                key={proposal.id.toString()}
                href={`/proposals/${proposal.id}`}
                className="cipher-card hover:border-blue-500 transition-colors"
              >
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-xl font-bold">{proposal.title}</h3>
                  <span className={proposal.status === 0 ? "text-blue-400" : proposal.status === 1 ? "text-orange-400" : "text-green-400"}>
                    {proposal.status === 0 ? "🟢 Active" : proposal.status === 1 ? "🟡 Ended" : "🟢 Decrypted"}
                  </span>
                </div>
                <div className="flex gap-4 text-sm text-gray-500">
                  <span>👥 {proposal.totalVoters.toString()} voters</span>
                  <span>📝 {proposal.options.length} options</span>
                  <span>🔒 Revealed: {proposal.revealed ? "Yes" : "No"}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

