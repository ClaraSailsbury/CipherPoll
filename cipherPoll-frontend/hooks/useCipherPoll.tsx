"use client";

import { useState, useEffect, useCallback } from "react";
import { Contract, JsonRpcSigner } from "ethers";
import { CipherPollABI } from "@/abi/CipherPollABI";
import { CipherPollAddresses } from "@/abi/CipherPollAddresses";
import { createFhevmInstance } from "@/fhevm/fhevmInstance";
import type { FhevmInstance } from "@/fhevm/types";

export type ProposalData = {
  id: bigint;
  creator: string;
  title: string;
  description: string;
  options: string[];
  createTime: bigint;
  endTime: bigint;
  voteType: number;
  status: number;
  revealed: boolean;
  totalVoters: bigint;
  minParticipants: bigint;
  allowEarlyEnd: boolean;
};

export function useCipherPoll(signer: JsonRpcSigner | null, chainId: number | null) {
  const [contract, setContract] = useState<Contract | null>(null);
  const [fhevmInstance, setFhevmInstance] = useState<FhevmInstance | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize contract
  useEffect(() => {
    if (!signer || !chainId) {
      setContract(null);
      return;
    }

    const addressInfo = (CipherPollAddresses as any)[chainId.toString()];
    if (!addressInfo || !addressInfo.address) {
      setError(`CipherPoll not deployed on chain ${chainId}`);
      return;
    }

    const contractInstance = new Contract(addressInfo.address, CipherPollABI.abi, signer);
    setContract(contractInstance);
  }, [signer, chainId]);

  // Initialize FHEVM instance
  useEffect(() => {
    if (!chainId || !signer) return;

    let cancelled = false;

    const initFhevm = async () => {
      try {
        const instance = await createFhevmInstance({
          provider: signer.provider as any,
          chainId,
        });
        if (!cancelled) {
          setFhevmInstance(instance);
        }
      } catch (err) {
        console.error("Failed to initialize FHEVM:", err);
        if (!cancelled) {
          setError("Failed to initialize encryption");
        }
      }
    };

    initFhevm();

    return () => {
      cancelled = true;
    };
  }, [chainId, signer]);

  const createProposal = useCallback(
    async (
      title: string,
      description: string,
      options: string[],
      durationSeconds: number,
      voteType: number,
      minParticipants: number = 0,
      allowEarlyEnd: boolean = false
    ) => {
      if (!contract) throw new Error("Contract not initialized");

      setLoading(true);
      setError(null);

      try {
        const tx = await contract.createProposal(
          title,
          description,
          options,
          durationSeconds,
          voteType,
          minParticipants,
          allowEarlyEnd
        );
        const receipt = await tx.wait();

        const event = receipt.logs.find((log: any) => {
          try {
            return contract.interface.parseLog(log)?.name === "ProposalCreated";
          } catch {
            return false;
          }
        });

        if (event) {
          const parsed = contract.interface.parseLog(event);
          return Number(parsed?.args[0]);
        }
        return null;
      } catch (err: any) {
        setError(err.message || "Failed to create proposal");
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [contract]
  );

  const voteSingle = useCallback(
    async (proposalId: number, optionIndex: number) => {
      if (!contract || !fhevmInstance || !signer) {
        throw new Error("Not initialized");
      }

      setLoading(true);
      setError(null);

      try {
        const contractAddress = await contract.getAddress();
        const userAddress = await signer.getAddress();

        const encrypted = await fhevmInstance
          .createEncryptedInput(contractAddress, userAddress)
          .add64(optionIndex)
          .encrypt();

        const tx = await contract.voteSingle(
          proposalId,
          encrypted.handles[0],
          encrypted.inputProof
        );
        await tx.wait();
      } catch (err: any) {
        setError(err.message || "Failed to vote");
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [contract, fhevmInstance, signer]
  );

  const voteMultiple = useCallback(
    async (proposalId: number, selectedOptions: number[]) => {
      if (!contract || !fhevmInstance || !signer) {
        throw new Error("Not initialized");
      }

      setLoading(true);
      setError(null);

      try {
        const contractAddress = await contract.getAddress();
        const userAddress = await signer.getAddress();

        let builder = fhevmInstance.createEncryptedInput(contractAddress, userAddress);
        selectedOptions.forEach((value) => {
          builder = builder.add64(value);
        });
        const encrypted = await builder.encrypt();

        const tx = await contract.voteMultiple(
          proposalId,
          encrypted.handles,
          encrypted.inputProof
        );
        await tx.wait();
      } catch (err: any) {
        setError(err.message || "Failed to vote");
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [contract, fhevmInstance, signer]
  );

  const getProposal = useCallback(
    async (proposalId: number): Promise<ProposalData | null> => {
      if (!contract) return null;

      try {
        const data = await contract.getProposal(proposalId);
        const proposalData = {
          id: data[0],
          creator: data[1],
          title: data[2],
          description: data[3],
          options: data[4],
          createTime: data[5],
          endTime: data[6],
          voteType: Number(data[7]),  // Explicitly convert to number
          status: Number(data[8]),    // Explicitly convert to number
          revealed: data[9],
          totalVoters: data[10],
          minParticipants: data[11],
          allowEarlyEnd: data[12],
        };
        console.log("Loaded proposal:", proposalId, "voteType:", proposalData.voteType, "status:", proposalData.status);
        return proposalData;
      } catch (err) {
        console.error("Failed to get proposal:", err);
        return null;
      }
    },
    [contract]
  );

  const getAllProposals = useCallback(
    async (offset: number = 0, limit: number = 10): Promise<number[]> => {
      if (!contract) return [];

      try {
        const ids = await contract.getAllProposals(offset, limit);
        return ids.map((id: bigint) => Number(id));
      } catch (err) {
        console.error("Failed to get proposals:", err);
        return [];
      }
    },
    [contract]
  );

  const getProposalCount = useCallback(async (): Promise<number> => {
    if (!contract) return 0;
    try {
      const count = await contract.getProposalCount();
      return Number(count);
    } catch {
      return 0;
    }
  }, [contract]);

  const hasVoted = useCallback(
    async (proposalId: number, address: string): Promise<boolean> => {
      if (!contract) return false;
      try {
        return await contract.hasVoted(proposalId, address);
      } catch {
        return false;
      }
    },
    [contract]
  );

  const revealResults = useCallback(
    async (proposalId: number) => {
      if (!contract) throw new Error("Contract not initialized");

      setLoading(true);
      setError(null);

      try {
        const tx = await contract.revealResults(proposalId);
        await tx.wait();
      } catch (err: any) {
        setError(err.message || "Failed to reveal results");
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [contract]
  );

  const getDecryptedResults = useCallback(
    async (proposalId: number): Promise<bigint[]> => {
      if (!contract || !fhevmInstance || !signer) {
        throw new Error("Not initialized");
      }

      try {
        const contractAddress = await contract.getAddress();
        const userAddress = await signer.getAddress();

        // Get encrypted vote handles from contract
        const handles = await contract.getOptionHandles(proposalId);
        
        console.log("Decrypting results for proposal", proposalId, "handles count:", handles.length);

        // Generate keypair for decryption
        const { publicKey, privateKey } = fhevmInstance.generateKeypair();
        
        // Create EIP712 signature for decryption
        const startTimestamp = Math.floor(Date.now() / 1000);
        const durationDays = 7;
        const eip712 = fhevmInstance.createEIP712(
          publicKey,
          [contractAddress],
          startTimestamp,
          durationDays
        );

        const signature = await signer.signTypedData(
          eip712.domain,
          { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification },
          eip712.message
        );

        // Prepare handles for bulk decryption
        const handlesForDecryption = handles.map((handle: any) => ({
          handle: handle,
          contractAddress: contractAddress
        }));

        console.log("Calling userDecrypt with", handlesForDecryption.length, "handles");

        // Decrypt all handles at once
        const results = await fhevmInstance.userDecrypt(
          handlesForDecryption,
          privateKey,
          publicKey,
          signature,
          [contractAddress],
          userAddress,
          startTimestamp,
          durationDays
        );

        // Extract decrypted values
        const decryptedVotes: bigint[] = [];
        for (let i = 0; i < handles.length; i++) {
          const handleStr = handles[i].toString();
          const value = results[handleStr];
          decryptedVotes.push(BigInt(value || 0));
          console.log(`Option ${i}: ${value} votes`);
        }

        return decryptedVotes;
      } catch (err: any) {
        console.error("Failed to get decrypted results:", err);
        throw err;
      }
    },
    [contract, fhevmInstance, signer]
  );

  const getUserVoteChoice = useCallback(
    async (proposalId: number, voterAddress: string): Promise<bigint | null> => {
      if (!contract || !fhevmInstance || !signer) {
        throw new Error("Not initialized");
      }

      try {
        const contractAddress = await contract.getAddress();
        const userAddress = await signer.getAddress();

        // Get encrypted vote choice handle from contract
        const handle = await contract.getUserVoteChoice(proposalId, voterAddress);
        
        console.log("Decrypting user vote choice for proposal", proposalId);

        // Generate keypair for decryption
        const { publicKey, privateKey } = fhevmInstance.generateKeypair();
        
        // Create EIP712 signature for decryption
        const startTimestamp = Math.floor(Date.now() / 1000);
        const durationDays = 7;
        const eip712 = fhevmInstance.createEIP712(
          publicKey,
          [contractAddress],
          startTimestamp,
          durationDays
        );

        const signature = await signer.signTypedData(
          eip712.domain,
          { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification },
          eip712.message
        );

        // Decrypt the handle
        const results = await fhevmInstance.userDecrypt(
          [{
            handle: handle,
            contractAddress: contractAddress
          }],
          privateKey,
          publicKey,
          signature,
          [contractAddress],
          userAddress,
          startTimestamp,
          durationDays
        );

        const handleStr = handle.toString();
        const value = results[handleStr];
        console.log(`User voted for option index: ${value}`);

        return BigInt(value || 0);
      } catch (err: any) {
        console.error("Failed to get user vote choice:", err);
        return null;
      }
    },
    [contract, fhevmInstance, signer]
  );

  return {
    contract,
    fhevmInstance,
    loading,
    error,
    createProposal,
    voteSingle,
    voteMultiple,
    getProposal,
    getAllProposals,
    getProposalCount,
    hasVoted,
    revealResults,
    getDecryptedResults,
    getUserVoteChoice,
  };
}

