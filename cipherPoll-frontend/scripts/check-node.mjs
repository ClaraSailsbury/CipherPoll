// Check if local Hardhat node is running
const HARDHAT_RPC = "http://127.0.0.1:8545";

async function checkNode() {
  try {
    const response = await fetch(HARDHAT_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "eth_blockNumber",
        params: [],
        id: 1
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    if (data.result) {
      console.log("✅ Hardhat node is running");
      return true;
    }
    throw new Error("No result from node");
  } catch (error) {
    console.error("❌ Hardhat node not running!");
    console.error("   Start it with: cd fhevm-hardhat-template && npx hardhat node");
    process.exit(1);
  }
}

checkNode();

