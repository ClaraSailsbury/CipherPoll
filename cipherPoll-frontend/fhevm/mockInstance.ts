import { JsonRpcProvider } from "ethers";

export async function createMockInstance(
  rpcUrl: string,
  chainId: number,
  metadata: {
    ACLAddress: string;
    InputVerifierAddress: string;
    KMSVerifierAddress: string;
  }
): Promise<any> {
  // Dynamic import to avoid bundling mock utils in production
  const { MockFhevmInstance } = await import("@fhevm/mock-utils");
  
  const provider = new JsonRpcProvider(rpcUrl);
  const instance = await MockFhevmInstance.create(provider, provider, {
    aclContractAddress: metadata.ACLAddress,
    chainId: chainId,
    gatewayChainId: 55815,
    inputVerifierContractAddress: metadata.InputVerifierAddress,
    kmsContractAddress: metadata.KMSVerifierAddress,
    verifyingContractAddressDecryption: "0x5ffdaAB0373E62E2ea2944776209aEf29E631A64",
    verifyingContractAddressInputVerification: "0x812b06e1CDCE800494b79fFE4f925A504a9A9810",
  });
  
  return instance;
}

