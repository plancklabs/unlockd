"use client";

import { useCallback } from "react";
import type { DedotClient } from "dedot";
import { useSendTransaction } from "@luno-kit/react";
import { toast } from "sonner";

interface TransferParams {
  target: string;
  locked: bigint;
  perBlock: bigint;
  startingBlock: number;
}

export function useVestedTransfer(client: DedotClient | null) {
  const { sendTransactionAsync, isPending } = useSendTransaction();

  const transfer = useCallback(
    async (params: TransferParams): Promise<boolean> => {
      if (!client) {
        toast.error("Client not connected");
        return false;
      }

      try {
        toast.info("Please sign the transaction in your wallet...");

        const extrinsic = client.tx.vesting.vestedTransfer(params.target, {
          locked: params.locked,
          perBlock: params.perBlock,
          startingBlock: params.startingBlock,
        });

        await sendTransactionAsync({ extrinsic });
        toast.success("Vested transfer created successfully!");
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to create vested transfer";
        if (message.includes("Cancelled") || message.includes("Rejected")) {
          toast.info("Transaction cancelled.");
        } else {
          toast.error(`Transfer failed: ${message}`);
        }
        return false;
      }
    },
    [client, sendTransactionAsync]
  );

  return { transfer, isPending };
}
