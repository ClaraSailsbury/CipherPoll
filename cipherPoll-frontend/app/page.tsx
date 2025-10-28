"use client";

import Link from "next/link";
import { useMetaMask } from "@/hooks/metamask/useMetaMask";

export default function WelcomePage() {
  const { isConnected, connect } = useMetaMask();

  const features = [
    {
      icon: "🔐",
      title: "Fully Encrypted",
      description: "Your votes are encrypted on-chain using FHEVM technology",
    },
    {
      icon: "🔒",
      title: "Private Voting",
      description: "Vote without revealing your choice until results are decrypted",
    },
    {
      icon: "⚡",
      title: "Fast & Secure",
      description: "Powered by Zama's FHEVM for secure homomorphic encryption",
    },
    {
      icon: "🌐",
      title: "Decentralized",
      description: "No central authority - all data stored on blockchain",
    },
  ];

  const steps = [
    { num: "1", text: "Connect your wallet", icon: "👛" },
    { num: "2", text: "Create or browse proposals", icon: "📋" },
    { num: "3", text: "Cast your encrypted vote", icon: "🗳️" },
    { num: "4", text: "Results revealed after voting", icon: "📊" },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-cyan-600 to-purple-600 animate-pulse" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-32">
          <div className="text-center">
            <h1 className="text-5xl sm:text-7xl font-bold mb-6">
              <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent">
                CipherPoll
              </span>
            </h1>
            <p className="text-xl sm:text-2xl text-gray-300 mb-4">
              Encrypted Voting, Decrypted Truth
            </p>
            <p className="text-lg text-gray-400 mb-8 max-w-2xl mx-auto">
              A revolutionary voting platform powered by Zama FHEVM, ensuring complete privacy 
              and transparency in decentralized decision-making
            </p>

            {!isConnected ? (
              <button
                onClick={connect}
                className="cipher-button text-lg px-8 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
              >
                🚀 Get Started
              </button>
            ) : (
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="/proposals"
                  className="cipher-button text-lg px-8 py-4 bg-blue-600 hover:bg-blue-700"
                >
                  📋 Browse Proposals
                </Link>
                <Link
                  href="/create"
                  className="cipher-button text-lg px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  ✨ Create Proposal
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">
          Why <span className="text-cyan-400">CipherPoll</span>?
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <div key={index} className="cipher-card text-center hover:border-cyan-500 transition-all hover:scale-105">
              <div className="text-5xl mb-4">{feature.icon}</div>
              <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
              <p className="text-gray-400 text-sm">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* How It Works Section */}
      <div className="bg-cipher-card/30 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">
            How It <span className="text-cyan-400">Works</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="relative">
                <div className="flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-600 to-cyan-600 flex items-center justify-center text-2xl font-bold mb-4">
                    {step.num}
                  </div>
                  <div className="text-4xl mb-2">{step.icon}</div>
                  <p className="text-gray-300">{step.text}</p>
                </div>
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-8 left-full w-full h-0.5 bg-gradient-to-r from-cyan-600 to-transparent -translate-x-1/2" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="cipher-card bg-gradient-to-br from-blue-900/20 to-purple-900/20 border-blue-500/30">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-cyan-400 mb-2">100%</div>
              <div className="text-gray-400">Privacy Guaranteed</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-cyan-400 mb-2">⚡</div>
              <div className="text-gray-400">Instant Encryption</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-cyan-400 mb-2">∞</div>
              <div className="text-gray-400">Unlimited Proposals</div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h2 className="text-3xl font-bold mb-4">
          Ready to Create Your First Poll?
        </h2>
        <p className="text-gray-400 mb-8">
          Join the future of private, decentralized voting
        </p>
        
        {!isConnected ? (
          <button
            onClick={connect}
            className="cipher-button text-lg px-8 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
          >
            Connect Wallet to Start
          </button>
        ) : (
          <Link
            href="/create"
            className="cipher-button inline-block text-lg px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          >
            ✨ Create Your First Proposal
          </Link>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-800 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-gray-500 text-sm">
          <p>Powered by Zama FHEVM • Built with Next.js & Ethereum</p>
          <p className="mt-2">© 2025 CipherPoll. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
