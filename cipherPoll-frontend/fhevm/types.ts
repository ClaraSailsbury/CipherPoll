import type { Eip1193Provider } from "ethers";

export type FhevmInstance = {
  createEncryptedInput(contractAddress: string, userAddress: string): EncryptedInputBuilder;
  getPublicKey(): string;
  getPublicParams(size?: number): string;
  generateKeypair(): { publicKey: string; privateKey: string };
  createEIP712(
    publicKey: string,
    contractAddresses: string[],
    startTimestamp: number,
    durationDays: number
  ): EIP712Data;
  userDecrypt(
    handles: HandleContractPair[],
    privateKey: string,
    publicKey: string,
    signature: string,
    contractAddresses: string[],
    userAddress: string,
    startTimestamp: number,
    durationDays: number
  ): Promise<Record<string, bigint>>;
};

export type HandleContractPair = {
  handle: any;
  contractAddress: string;
};

export type EIP712Data = {
  domain: {
    chainId: number;
    name: string;
    verifyingContract: string;
    version: string;
  };
  types: {
    [key: string]: { name: string; type: string }[];
  };
  message: any;
};

export type EncryptedInputBuilder = {
  add64(value: number | bigint): EncryptedInputBuilder;
  encrypt(): Promise<EncryptedInput>;
};

export type EncryptedInput = {
  handles: string[];
  inputProof: string;
};

export type CreateFhevmInstanceParams = {
  provider: Eip1193Provider | string;
  chainId: number;
};

