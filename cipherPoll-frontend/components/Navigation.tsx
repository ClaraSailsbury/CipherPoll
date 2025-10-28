"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMetaMask } from "@/hooks/metamask/useMetaMask";

export function Navigation() {
  const pathname = usePathname();
  const { account, isConnected, connect, disconnect } = useMetaMask();

  const navLinks = [
    { href: "/", label: "Home", icon: "🏠" },
    { href: "/proposals", label: "Proposals", icon: "📋" },
    { href: "/create", label: "Create", icon: "✨" },
    { href: "/my-proposals", label: "My Proposals", icon: "📝" },
    { href: "/my-votes", label: "My Votes", icon: "🗳️" },
  ];

  return (
    <nav className="border-b border-gray-800 bg-cipher-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="text-2xl font-bold">
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                CipherPoll
              </span>
            </div>
            <span className="text-xs text-gray-500 hidden sm:block">v1.0</span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-gray-300 hover:bg-gray-800 hover:text-white"
                  }`}
                >
                  <span className="mr-1">{link.icon}</span>
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Wallet Connection */}
          <div className="flex items-center gap-3">
            {!isConnected ? (
              <button onClick={connect} className="cipher-button text-sm">
                Connect Wallet
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <div className="hidden sm:block text-right">
                  <div className="text-xs text-gray-400">Connected</div>
                  <div className="text-sm font-mono text-blue-400">
                    {account?.slice(0, 6)}...{account?.slice(-4)}
                  </div>
                </div>
                <button
                  onClick={disconnect}
                  className="px-3 py-1.5 text-sm border border-gray-700 rounded-lg hover:border-red-500 hover:text-red-400 transition-colors"
                >
                  Disconnect
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden pb-3 flex gap-2 overflow-x-auto">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-gray-300 hover:bg-gray-800"
                }`}
              >
                {link.icon} {link.label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}


