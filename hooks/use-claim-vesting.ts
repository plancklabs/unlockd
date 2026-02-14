"use client";

import { useCallback } from "react";
import type { DedotClient } from "dedot";
import { useSendTransaction } from "@luno-kit/react";
import { toast } from "sonner";

export function useClaimVesting(client: DedotClient | null) {
  const {
    sendTransactionAsync,
    isPending,
  } = useSendTransaction();

  const claim = useCallback(async () => {
    if (!client) {
      toast.error("Client not connected");
      return;
    }

    try {
      toast.info("Please sign the transaction in your wallet...");

      const extrinsic = client.tx.vesting.vest();

      const result = await sendTransactionAsync({ extrinsic });

      toast.success(
        `Vesting claimed successfully! Block: ${result.blockHash}`
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to claim vesting";
      if (message.includes("Cancelled") || message.includes("Rejected")) {
        toast.info("Transaction cancelled.");
      } else {
        toast.error(`Claim failed: ${message}`);
      }
    }
  }, [client, sendTransactionAsync]);

  return { claim, isPending };
}
