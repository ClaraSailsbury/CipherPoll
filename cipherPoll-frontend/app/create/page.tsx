"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMetaMask } from "@/hooks/metamask/useMetaMask";
import { useCipherPoll } from "@/hooks/useCipherPoll";

export default function CreateProposalPage() {
  const router = useRouter();
  const { signer, chainId, isConnected } = useMetaMask();
  const { createProposal, loading } = useCipherPoll(signer, chainId);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [voteType, setVoteType] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(300); // Default 5 minutes for testing

  const addOption = () => {
    if (options.length < 10) {
      setOptions([...options, ""]);
    }
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title || !description || options.some((o) => !o.trim())) {
      alert("Please fill all fields");
      return;
    }

    console.log("Creating proposal with voteType:", voteType, typeof voteType);
    console.log("Full params:", {
      title,
      description,
      options,
      durationSeconds: durationSeconds,
      voteType,
      minParticipants: 0,
      allowEarlyEnd: false
    });

    try {
      const proposalId = await createProposal(
        title,
        description,
        options,
        durationSeconds,
        voteType,
        0,
        false
      );

      if (proposalId !== null) {
        alert(`✅ Proposal created successfully! ID: ${proposalId}\n\nVote Type: ${voteType === 0 ? 'Single Choice' : 'Multiple Choice'}\n\nRedirecting to proposal page...`);
        router.push(`/proposals/${proposalId}`);
      }
    } catch (err) {
      console.error(err);
      alert("❌ Failed to create proposal. Please try again.");
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen p-8 flex items-center justify-center">
        <div className="cipher-card text-center">
          <h2 className="text-2xl mb-4">Connect Wallet</h2>
          <p className="text-gray-400">Please connect your wallet to create a proposal</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Create New Proposal</h1>

        <form onSubmit={handleSubmit} className="cipher-card space-y-6">
          {/* Title */}
          <div>
            <label className="block mb-2 font-semibold">Proposal Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="cipher-input"
              placeholder="e.g., Best Programming Language?"
              maxLength={100}
              required
            />
            <div className="text-xs text-gray-500 mt-1">{title.length}/100</div>
          </div>

          {/* Description */}
          <div>
            <label className="block mb-2 font-semibold">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="cipher-input"
              rows={4}
              placeholder="Describe your proposal..."
              maxLength={2000}
              required
            />
            <div className="text-xs text-gray-500 mt-1">{description.length}/2000</div>
          </div>

          {/* Options */}
          <div>
            <label className="block mb-2 font-semibold">Options</label>
            {options.map((option, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={option}
                  onChange={(e) => updateOption(index, e.target.value)}
                  className="cipher-input"
                  placeholder={`Option ${index + 1}`}
                  maxLength={50}
                  required
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    className="px-4 py-2 bg-red-600 rounded-lg hover:bg-red-700"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
            {options.length < 10 && (
              <button
                type="button"
                onClick={addOption}
                className="text-blue-400 hover:underline text-sm"
              >
                + Add Option
              </button>
            )}
          </div>

          {/* Vote Type */}
          <div>
            <label className="block mb-2 font-semibold">Vote Type</label>
            <select
              value={voteType}
              onChange={(e) => setVoteType(Number(e.target.value))}
              className="cipher-input"
            >
              <option value={0}>Single Choice (vote for one option)</option>
              <option value={1}>Multiple Choice (vote for multiple options)</option>
            </select>
            <div className="text-xs text-gray-500 mt-1">
              Current selection: {voteType === 0 ? "Single Choice (0)" : "Multiple Choice (1)"}
            </div>
          </div>

          {/* Duration */}
          <div>
            <label className="block mb-2 font-semibold">Voting Duration</label>
            <select
              value={durationSeconds}
              onChange={(e) => setDurationSeconds(Number(e.target.value))}
              className="cipher-input"
            >
              <optgroup label="🧪 Testing (Quick)">
                <option value={60}>1 Minute</option>
                <option value={120}>2 Minutes</option>
                <option value={300}>5 Minutes (Default for testing)</option>
                <option value={600}>10 Minutes</option>
                <option value={1800}>30 Minutes</option>
                <option value={3600}>1 Hour</option>
              </optgroup>
              <optgroup label="📅 Production">
                <option value={86400}>1 Day</option>
                <option value={259200}>3 Days</option>
                <option value={604800}>7 Days</option>
                <option value={1209600}>14 Days</option>
                <option value={2592000}>30 Days</option>
              </optgroup>
            </select>
            <div className="text-xs text-gray-500 mt-1">
              {durationSeconds < 3600 
                ? `⚡ ${Math.floor(durationSeconds / 60)} minutes (for testing)`
                : durationSeconds < 86400
                ? `${Math.floor(durationSeconds / 3600)} hours`
                : `${Math.floor(durationSeconds / 86400)} days`
              }
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="cipher-button w-full"
          >
            {loading ? "Creating..." : "Create Proposal"}
          </button>
        </form>
      </div>
    </div>
  );
}

