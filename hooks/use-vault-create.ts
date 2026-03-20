"use client";

import { useCallback } from "react";
import type { DedotClient } from "dedot";
import { useAccount } from "@luno-kit/react";
import { useSendTransaction } from "@luno-kit/react";
import { toast } from "sonner";
import { getVaultContract, toH160, ensureAccountMapped } from "@/lib/vault";

interface VaultCreateParams {
  beneficiary: string; // SS58 address — will be converted to H160
  cliffDuration: bigint;
  vestingDuration: bigint;
  revocable: boolean;
  startTime: bigint; // 0 = now, or a future unix timestamp
  label: string;
  value: bigint; // Amount of native tokens to lock (in planck)
}

export function useVaultCreate(
  client: DedotClient | null,
  chainGenesisHash: string
) {
  const { account } = useAccount();
  const { sendTransactionAsync, isPending } = useSendTransaction();

  const createSchedule = useCallback(
    async (params: VaultCreateParams): Promise<boolean> => {
      if (!client || !account?.address) {
        toast.error("Client not connected");
        return false;
      }

      const vault = getVaultContract(client, chainGenesisHash);
      if (!vault) {
        toast.error("Vault contract not available on this chain");
        return false;
      }

      // Ensure account is mapped before contract interaction
      const mapped = await ensureAccountMapped(
        client,
        account.address,
        sendTransactionAsync
      );
      if (!mapped) {
        toast.error("Account mapping required. Please try again.");
        return false;
      }

      try {
        toast.info("Please sign the transaction in your wallet...");
        const beneficiaryH160 = toH160(params.beneficiary);
        const extrinsic = vault.tx.createSchedule(
          beneficiaryH160,
          params.cliffDuration,
          params.vestingDuration,
          params.revocable,
          params.startTime,
          params.label,
          { value: params.value }
        );
        await sendTransactionAsync({ extrinsic });
        toast.success("Vesting schedule created!");
        return true;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to create vesting schedule";
        if (message.includes("Cancelled") || message.includes("Rejected")) {
          toast.info("Transaction cancelled.");
        } else {
          toast.error(`Creation failed: ${message}`);
        }
        return false;
      }
    },
    [client, account?.address, chainGenesisHash, sendTransactionAsync]
  );

  return { createSchedule, isPending };
}
