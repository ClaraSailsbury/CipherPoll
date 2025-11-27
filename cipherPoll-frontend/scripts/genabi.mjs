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

// Check if we're in Vercel build environment (no parent directory access)
const isVercelBuild = !fs.existsSync(dir) || process.env.VERCEL === "1";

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

// Try to read existing ABI file if in Vercel build
function readExistingABI() {
  const abiFile = path.join(outdir, `${CONTRACT_NAME}ABI.ts`);
  if (fs.existsSync(abiFile)) {
    try {
      const content = fs.readFileSync(abiFile, "utf-8");
      // Extract the ABI object from the TypeScript file
      const match = content.match(/export const \w+ABI = ({[\s\S]*?}) as const;/);
      if (match) {
        // Use JSON.parse after cleaning up the string
        const jsonStr = match[1].replace(/\s+/g, ' ').trim();
        const abiObj = JSON.parse(jsonStr);
        return abiObj.abi;
      }
    } catch (e) {
      console.warn("⚠️  Could not read existing ABI file:", e.message);
    }
  }
  return null;
}

// Try to read existing Addresses file
function readExistingAddresses() {
  const addressesFile = path.join(outdir, `${CONTRACT_NAME}Addresses.ts`);
  if (fs.existsSync(addressesFile)) {
    try {
      const content = fs.readFileSync(addressesFile, "utf-8");
      // Extract Sepolia address
      const sepoliaMatch = content.match(/"11155111":\s*{\s*address:\s*"([^"]+)"/);
      if (sepoliaMatch) {
        return sepoliaMatch[1];
      }
    } catch (e) {
      console.warn("⚠️  Could not read existing Addresses file:", e.message);
    }
  }
  return null;
}

let deployLocalhost, deploySepolia;

if (isVercelBuild) {
  console.log("🌐 Vercel build detected, using existing deployment files");
  
  // Use existing ABI if available
  const existingABI = readExistingABI();
  const existingSepoliaAddress = readExistingAddresses();
  
  // Hardcoded Sepolia deployment info (fallback)
  const SEPOLIA_ADDRESS = existingSepoliaAddress || "0x06bCFE97FF07873d63c690E2c72A76FF09A30e06";
  
  if (existingABI) {
    console.log("✅ Using existing ABI and addresses from repository");
    deployLocalhost = {
      abi: existingABI,
      address: "0x0000000000000000000000000000000000000000",
      chainId: 31337,
      chainName: "localhost"
    };
    deploySepolia = {
      abi: existingABI,
      address: SEPOLIA_ADDRESS,
      chainId: 11155111,
      chainName: "sepolia"
    };
  } else {
    console.error("❌ No existing ABI found and cannot access deployment files in Vercel build");
    console.error("   Please ensure ABI files are committed to the repository");
    process.exit(1);
  }
} else {
  // Localhost deployment (required)
  deployLocalhost = readDeployment("localhost", 31337, CONTRACT_NAME, false);

  // Sepolia deployment (optional)
  deploySepolia = readDeployment("sepolia", 11155111, CONTRACT_NAME, true);
  if (!deploySepolia) {
    deploySepolia = { 
      abi: deployLocalhost.abi, 
      address: "0x0000000000000000000000000000000000000000",
      chainId: 11155111,
      chainName: "sepolia"
    };
  }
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

