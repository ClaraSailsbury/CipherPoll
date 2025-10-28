"use client";

import { useState, useEffect, useCallback } from "react";
import { BrowserProvider, JsonRpcSigner } from "ethers";

const WALLET_CONNECTED_KEY = "cipherpoll_wallet_connected";

export function useMetaMask() {
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [signer, setSigner] = useState<JsonRpcSigner | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const connect = useCallback(async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      alert("MetaMask not detected. Please install MetaMask.");
      return;
    }

    try {
      setIsConnecting(true);
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      const network = await provider.getNetwork();
      const signer = await provider.getSigner();

      setProvider(provider);
      setSigner(signer);
      setAccount(accounts[0]);
      setChainId(Number(network.chainId));

      // Save connection state to localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem(WALLET_CONNECTED_KEY, "true");
      }
    } catch (error) {
      console.error("Failed to connect:", error);
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setAccount(null);
    setChainId(null);
    setProvider(null);
    setSigner(null);

    // Clear connection state from localStorage
    if (typeof window !== "undefined") {
      localStorage.removeItem(WALLET_CONNECTED_KEY);
    }
  }, []);

  // Auto-reconnect on page load if previously connected
  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum) return;

    const wasConnected = localStorage.getItem(WALLET_CONNECTED_KEY);
    if (wasConnected === "true") {
      // Attempt to reconnect silently
      const reconnect = async () => {
        try {
          const provider = new BrowserProvider(window.ethereum);
          const accounts = await provider.send("eth_accounts", []); // Use eth_accounts instead of eth_requestAccounts to avoid popup
          
          if (accounts.length > 0) {
            const network = await provider.getNetwork();
            const signer = await provider.getSigner();

            setProvider(provider);
            setSigner(signer);
            setAccount(accounts[0]);
            setChainId(Number(network.chainId));
          } else {
            // No accounts found, clear the connection state
            localStorage.removeItem(WALLET_CONNECTED_KEY);
          }
        } catch (error) {
          console.error("Failed to reconnect:", error);
          localStorage.removeItem(WALLET_CONNECTED_KEY);
        }
      };

      reconnect();
    }
  }, []);

  // Listen for account and network changes
  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length > 0) {
        setAccount(accounts[0]);
        // Update signer when account changes
        const updateSigner = async () => {
          if (provider) {
            const signer = await provider.getSigner();
            setSigner(signer);
          }
        };
        updateSigner();
      } else {
        disconnect();
      }
    };

    const handleChainChanged = (chainIdHex: string) => {
      setChainId(parseInt(chainIdHex, 16));
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum?.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum?.removeListener("chainChanged", handleChainChanged);
    };
  }, [disconnect, provider]);

  return {
    account,
    chainId,
    provider,
    signer,
    isConnecting,
    isConnected: !!account,
    connect,
    disconnect,
  };
}

declare global {
  interface Window {
    ethereum?: any;
  }
}

