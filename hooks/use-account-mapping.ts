"use client";

import { useState, useEffect, useCallback } from "react";
import type { DedotClient } from "dedot";
import { useSendTransaction } from "@luno-kit/react";
import { toast } from "sonner";
import { checkAccountMapped, ensureAccountMapped } from "@/lib/vault";

export function useAccountMapping(
  client: DedotClient | null,
  address: string | undefined
) {
  const [isMapped, setIsMapped] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);
  const { sendTransactionAsync, isPending } = useSendTransaction();

  useEffect(() => {
    if (!client || !address) {
      setIsMapped(null);
      return;
    }

    let cancelled = false;

    const check = async () => {
      setChecking(true);
      const result = await checkAccountMapped(client, address);
      if (!cancelled) {
        setIsMapped(result);
        setChecking(false);
      }
    };

    check();
    return () => {
      cancelled = true;
    };
  }, [client, address]);

  const mapAccount = useCallback(async (): Promise<boolean> => {
    if (!client || !address) {
      toast.error("Client not connected");
      return false;
    }

    toast.info("Please sign the account mapping transaction...");
    const success = await ensureAccountMapped(
      client,
      address,
      sendTransactionAsync
    );

    if (success) {
      setIsMapped(true);
      toast.success("Account mapped successfully!");
    } else {
      toast.error("Account mapping failed.");
    }

    return success;
  }, [client, address, sendTransactionAsync]);

  return { isMapped, checking, mapAccount, isPending };
}
