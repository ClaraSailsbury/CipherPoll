import * as fs from "fs";
import * as path from "path";

const CONTRACT_NAME = "CipherPoll";
const rel = "../fhevm-hardhat-template";
const outdir = path.resolve("./abi");

if (!fs.existsSync(outdir)) {
  fs.mkdirSync(outdir, { recursive: true });
}

const dir = path.resolve(rel);
const deploymentsDir = path.join(dir, "deployments");

function readDeployment(chainName, chainId, contractName, optional) {
  const chainDeploymentDir = path.join(deploymentsDir, chainName);

  if (!fs.existsSync(chainDeploymentDir)) {
    if (!optional) {
      console.error(`❌ Unable to locate '${chainDeploymentDir}' directory.`);
      console.error(`   Run: cd fhevm-hardhat-template && npx hardhat deploy --network ${chainName}`);
      process.exit(1);
    }
    return undefined;
  }

  const deploymentFile = path.join(chainDeploymentDir, `${contractName}.json`);
  if (!fs.existsSync(deploymentFile)) {
    if (!optional) {
      console.error(`❌ Contract ${contractName}.json not found in ${chainDeploymentDir}`);
      process.exit(1);
    }
    return undefined;
  }

  const jsonString = fs.readFileSync(deploymentFile, "utf-8");
  const obj = JSON.parse(jsonString);
  obj.chainId = chainId;
  obj.chainName = chainName;

  return obj;
}

// Localhost deployment (required)
const deployLocalhost = readDeployment("localhost", 31337, CONTRACT_NAME, false);

// Sepolia deployment (optional)
let deploySepolia = readDeployment("sepolia", 11155111, CONTRACT_NAME, true);
if (!deploySepolia) {
  deploySepolia = { 
    abi: deployLocalhost.abi, 
    address: "0x0000000000000000000000000000000000000000",
    chainId: 11155111,
    chainName: "sepolia"
  };
}

// Verify ABI compatibility
if (deployLocalhost && deploySepolia && deploySepolia.address !== "0x0000000000000000000000000000000000000000") {
  if (JSON.stringify(deployLocalhost.abi) !== JSON.stringify(deploySepolia.abi)) {
    console.error("❌ ABI mismatch between localhost and Sepolia deployments");
    process.exit(1);
  }
}

// Generate ABI file
const tsABI = `/*
  This file is auto-generated.
  Command: 'npm run dev' or 'npm run build'
*/
export const ${CONTRACT_NAME}ABI = ${JSON.stringify({ abi: deployLocalhost.abi }, null, 2)} as const;
`;

// Generate Addresses file
const tsAddresses = `/*
  This file is auto-generated.
  Command: 'npm run dev' or 'npm run build'
*/
export const ${CONTRACT_NAME}Addresses = { 
  "11155111": { 
    address: "${deploySepolia.address}", 
    chainId: 11155111, 
    chainName: "sepolia" 
  },
  "31337": { 
    address: "${deployLocalhost.address}", 
    chainId: 31337, 
    chainName: "localhost" 
  },
} as const;
`;

fs.writeFileSync(path.join(outdir, `${CONTRACT_NAME}ABI.ts`), tsABI, "utf-8");
fs.writeFileSync(path.join(outdir, `${CONTRACT_NAME}Addresses.ts`), tsAddresses, "utf-8");

console.log(`✅ Generated ${path.join(outdir, `${CONTRACT_NAME}ABI.ts`)}`);
console.log(`✅ Generated ${path.join(outdir, `${CONTRACT_NAME}Addresses.ts`)}`);

