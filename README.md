# CipherPoll - Encrypted Voting, Decrypted Truth

> A revolutionary privacy-preserving voting platform powered by Zama FHEVM that enables completely private and transparent on-chain voting

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Solidity](https://img.shields.io/badge/Solidity-0.8.27-green.svg)
![Next.js](https://img.shields.io/badge/Next.js-15-black.svg)

## 🌟 Overview

**CipherPoll** is a decentralized voting platform built on Zama FHEVM (Fully Homomorphic Encryption Virtual Machine) that ensures complete voter privacy while maintaining transparency. Unlike traditional voting systems, CipherPoll leverages fully homomorphic encryption to allow voters to cast encrypted votes that remain confidential throughout the voting period, with results revealed only after voting concludes.

### Key Features

- 🔐 **Fully Encrypted Voting** - Votes are encrypted on-chain using FHEVM technology
- 🔒 **Private Voting** - Vote without revealing your choice until results are decrypted
- ⚡ **Fast & Secure** - Powered by Zama's FHEVM for secure homomorphic encryption
- 🌐 **Decentralized** - No central authority - all data stored on blockchain
- 🗳️ **Flexible Voting** - Support for single-choice and multiple-choice voting
- 📊 **Transparent Results** - Decrypted results available after voting period ends

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Git
- MetaMask or compatible wallet
- Testnet ETH (for Sepolia testing)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd zama_voting_0005

# Install contracts dependencies
cd fhevm-hardhat-template
npm install

# Install frontend dependencies
cd ../cipherPoll-frontend
npm install
```

### Local Development

1. **Start Hardhat node** (in terminal 1):
```bash
cd fhevm-hardhat-template
npx hardhat node
```

2. **Deploy contracts** (in terminal 2):
```bash
cd fhevm-hardhat-template
npx hardhat deploy --network localhost
```

3. **Start frontend** (in terminal 3):
```bash
cd cipherPoll-frontend
npm run dev:mock
```

4. **Access the dApp**: Open [http://localhost:3000](http://localhost:3000)

### Sepolia Testnet

1. **Deploy to Sepolia**:
```bash
cd fhevm-hardhat-template
npx hardhat deploy --network sepolia
```

2. **Start frontend in Sepolia mode**:
```bash
cd cipherPoll-frontend
npm run dev
```

**Contract Address (Sepolia)**: `0x06bCFE97FF07873d63c690E2c72A76FF09A30e06`  
[View on Etherscan](https://sepolia.etherscan.io/address/0x06bCFE97FF07873d63c690E2c72A76FF09A30e06)

## 📁 Project Structure

```
zama_voting_0005/
├── fhevm-hardhat-template/    # Smart contracts (Solidity + Hardhat)
│   ├── contracts/             # Solidity contracts
│   │   └── CipherPoll.sol     # Main voting contract
│   ├── deploy/                # Deployment scripts
│   ├── test/                  # Contract tests
│   └── hardhat.config.ts      # Hardhat configuration
│
├── cipherPoll-frontend/        # Next.js frontend application
│   ├── app/                   # Next.js app router
│   │   ├── page.tsx          # Welcome page
│   │   ├── proposals/        # Proposal pages
│   │   ├── create/           # Create proposal
│   │   ├── my-proposals/     # User proposals
│   │   └── my-votes/         # User votes
│   ├── components/            # React components
│   ├── hooks/                 # Custom hooks
│   ├── fhevm/                # FHEVM integration
│   └── abi/                  # Contract ABI and addresses
│
├── .gitignore                 # Git ignore rules
└── README.md                  # This file
```

## 🔧 How It Works

### Voting Flow

1. **Proposal Creation**: Users create proposals with title, description, options, and voting parameters
2. **Encrypted Voting**: Voters cast votes that are encrypted using FHEVM before submission
3. **On-Chain Storage**: Encrypted votes are stored on the blockchain
4. **Result Decryption**: After voting ends, the creator decrypts and reveals results

### FHEVM Integration

CipherPoll uses FHEVM's native capabilities:

- **`FHE.fromExternal()`**: Validates and imports encrypted inputs
- **`FHE.add()`**: Performs homomorphic addition for vote counting
- **`FHE.allow()`**: Authorizes decryption for result reveal
- **`userDecrypt()`**: Decrypts results on the client side

### Security Features

- ✅ Vote privacy during active voting period
- ✅ Immutable on-chain record
- ✅ Authorized result decryption only
- ✅ Prevent duplicate voting
- ✅ Time-bound voting periods

## 🛠️ Development

### Contracts

```bash
# Compile contracts
npx hardhat compile

# Run tests
npx hardhat test

# Generate types
npx hardhat typechain

# Deploy to network
npx hardhat deploy --network <network>
```

### Frontend

```bash
# Development mode (localhost + mock FHEVM)
npm run dev:mock

# Development mode (Sepolia + real FHEVM)
npm run dev

# Build for production
npm run build

# Generate ABI/address files
node scripts/genabi.mjs
```

## 📊 Contract Interface

### Core Functions

- `createProposal()` - Create a new voting proposal
- `voteSingle()` - Vote for a single option
- `voteMultiple()` - Vote for multiple options
- `revealResults()` - Decrypt and reveal voting results
- `getProposal()` - Get proposal details
- `getOptionHandles()` - Get encrypted vote handles for decryption

### Events

- `ProposalCreated` - Emitted when a proposal is created
- `VoteCasted` - Emitted when a vote is cast
- `VotingEnded` - Emitted when voting period ends
- `ResultsRevealed` - Emitted when results are decrypted

## 🌐 Networks

### Localhost (Development)
- **Chain ID**: 31337
- **RPC**: http://localhost:8545
- **FHEVM**: Mock implementation for testing

### Sepolia (Testnet)
- **Chain ID**: 11155111
- **RPC**: https://sepolia.infura.io/v3/YOUR_KEY
- **FHEVM**: Real Zama FHEVM Relayer SDK
- **Contract**: `0x06bCFE97FF07873d63c690E2c72A76FF09A30e06`

## 🧪 Testing

```bash
# Run all tests
cd fhevm-hardhat-template
npx hardhat test

# Run specific test
npx hardhat test test/CipherPoll.ts

# Test coverage
npx hardhat coverage
```

## 📝 License

MIT License

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📚 Resources

- [Zama FHEVM Documentation](https://docs.zama.ai/fhevm)
- [FHEVM Hardhat Plugin](https://github.com/zama-ai/fhevm-hardhat-plugin)
- [Next.js Documentation](https://nextjs.org/docs)
- [Hardhat Documentation](https://hardhat.org/docs)

## ⚠️ Disclaimer

This is a demonstration project for educational purposes. Use at your own risk.

## 📧 Contact

For questions or support, please open an issue on GitHub.

---

**Made with 🔐 by the CipherPoll Team**

