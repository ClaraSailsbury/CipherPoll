import type { CreateFhevmInstanceParams, FhevmInstance } from "./types";

const SEPOLIA_CHAIN_ID = 11155111;
const LOCALHOST_CHAIN_ID = 31337;

declare global {
  interface Window {
    relayerSDK?: {
      initSDK: (options?: any) => Promise<boolean>;
      createInstance: (config: any) => Promise<FhevmInstance>;
      SepoliaConfig: any;
      __initialized__?: boolean;
    };
  }
}

async function loadRelayerSDK(): Promise<void> {
  if (typeof window === "undefined") {
    throw new Error("Cannot load Relayer SDK in non-browser environment");
  }

  if (window.relayerSDK) {
    return;
  }

  const SDK_CDN_URL = "https://cdn.jsdelivr.net/npm/@zama-fhe/relayer-sdk@latest/bundle.min.js";

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SDK_CDN_URL;
    script.type = "text/javascript";
    script.async = true;

    script.onload = () => {
      if (!window.relayerSDK) {
        reject(new Error("Relayer SDK failed to load"));
      }
      resolve();
    };

    script.onerror = () => reject(new Error(`Failed to load SDK from ${SDK_CDN_URL}`));

    document.head.appendChild(script);
  });
}

async function checkForLocalMockNode(rpcUrl: string): Promise<{
  isMock: boolean;
  metadata?: {
    ACLAddress: string;
    InputVerifierAddress: string;
    KMSVerifierAddress: string;
  };
}> {
  if (typeof window === "undefined") return { isMock: false };

  try {
    const response = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "web3_clientVersion",
        params: [],
        id: 1
      })
    });

    const data = await response.json();
    if (data.result && data.result.toLowerCase().includes("hardhat")) {
      // Check for FHEVM metadata
      const metaResponse = await fetch(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "fhevm_relayer_metadata",
          params: [],
          id: 2
        })
      });
      const metaData = await metaResponse.json();
      if (metaData.result) {
        return {
          isMock: true,
          metadata: {
            ACLAddress: metaData.result.ACLAddress,
            InputVerifierAddress: metaData.result.InputVerifierAddress,
            KMSVerifierAddress: metaData.result.KMSVerifierAddress,
          }
        };
      }
    }
  } catch {
    // Not a mock node
  }
  return { isMock: false };
}

export async function createFhevmInstance(
  params: CreateFhevmInstanceParams
): Promise<FhevmInstance> {
  const { chainId } = params;

  // Check if it's localhost with mock
  if (chainId === LOCALHOST_CHAIN_ID) {
    const rpcUrl = typeof params.provider === "string" ? params.provider : "http://localhost:8545";
    const { isMock, metadata } = await checkForLocalMockNode(rpcUrl);

    if (isMock && metadata) {
      // Dynamic import to avoid bundling mock utils in production
      const { createMockInstance } = await import("./mockInstance");
      return createMockInstance(rpcUrl, chainId, metadata);
    }
  }

  // Use real Relayer SDK
  await loadRelayerSDK();

  if (!window.relayerSDK) {
    throw new Error("Relayer SDK not available");
  }

  if (!window.relayerSDK.__initialized__) {
    await window.relayerSDK.initSDK();
    window.relayerSDK.__initialized__ = true;
  }

  const instance = await window.relayerSDK.createInstance({
    ...window.relayerSDK.SepoliaConfig,
    network: params.provider,
  });

  return instance;
}

