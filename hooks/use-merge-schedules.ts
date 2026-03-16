"use client";

import { useCallback } from "react";
import type { DedotClient } from "dedot";
import { useSendTransaction } from "@luno-kit/react";
import { toast } from "sonner";

export function useMergeSchedules(client: DedotClient | null) {
  const { sendTransactionAsync, isPending } = useSendTransaction();

  const merge = useCallback(
    async (index1: number, index2: number): Promise<boolean> => {
      if (!client) {
        toast.error("Client not connected");
        return false;
      }

      try {
        toast.info("Please sign the transaction in your wallet...");

        const extrinsic = client.tx.vesting.mergeSchedules(index1, index2);

        await sendTransactionAsync({ extrinsic });
        toast.success("Schedules merged successfully!");
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to merge schedules";
        if (message.includes("Cancelled") || message.includes("Rejected")) {
          toast.info("Transaction cancelled.");
        } else {
          toast.error(`Merge failed: ${message}`);
        }
        return false;
      }
    },
    [client, sendTransactionAsync]
  );

  return { merge, isPending };
}
