"use client";

import { useCallback } from "react";
import type { DedotClient } from "dedot";
import { useAccount } from "@luno-kit/react";
import { useSendTransaction } from "@luno-kit/react";
import { toast } from "sonner";
import { getVaultContract, ensureAccountMapped } from "@/lib/vault";

export function useVaultClaim(
  client: DedotClient | null,
  chainGenesisHash: string
) {
  const { account } = useAccount();
  const { sendTransactionAsync, isPending } = useSendTransaction();

  const claim = useCallback(
    async (scheduleId: bigint): Promise<boolean> => {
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
        const extrinsic = vault.tx.claim(scheduleId);
        await sendTransactionAsync({ extrinsic });
        toast.success("Tokens claimed successfully!");
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to claim";
        if (message.includes("Cancelled") || message.includes("Rejected")) {
          toast.info("Transaction cancelled.");
        } else {
          toast.error(`Claim failed: ${message}`);
        }
        return false;
      }
    },
    [client, account?.address, chainGenesisHash, sendTransactionAsync]
  );

  const claimAmount = useCallback(
    async (scheduleId: bigint, amount: bigint): Promise<boolean> => {
      if (!client || !account?.address) {
        toast.error("Client not connected");
        return false;
      }

      const vault = getVaultContract(client, chainGenesisHash);
      if (!vault) {
        toast.error("Vault contract not available on this chain");
        return false;
      }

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
        const extrinsic = vault.tx.claimAmount(scheduleId, amount);
        await sendTransactionAsync({ extrinsic });
        toast.success("Tokens claimed successfully!");
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to claim";
        if (message.includes("Cancelled") || message.includes("Rejected")) {
          toast.info("Transaction cancelled.");
        } else {
          toast.error(`Claim failed: ${message}`);
        }
        return false;
      }
    },
    [client, account?.address, chainGenesisHash, sendTransactionAsync]
  );

  return { claim, claimAmount, isPending };
}
