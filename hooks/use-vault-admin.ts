"use client";

import { useState, useEffect, useCallback } from "react";
import type { DedotClient } from "dedot";
import { useAccount } from "@luno-kit/react";
import { useSendTransaction } from "@luno-kit/react";
import { toast } from "sonner";
import { getVaultContract, toH160, ensureAccountMapped } from "@/lib/vault";
import type { VaultSchedule } from "./use-vault-schedules";

export function useVaultAdmin(
  client: DedotClient | null,
  address: string | undefined,
  chainGenesisHash: string
) {
  const [adminSchedules, setAdminSchedules] = useState<VaultSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchCount, setFetchCount] = useState(0);
  const { account } = useAccount();
  const { sendTransactionAsync, isPending } = useSendTransaction();

  const refetch = useCallback(() => {
    setFetchCount((c) => c + 1);
  }, []);

  useEffect(() => {
    if (!client || !address) {
      setAdminSchedules([]);
      setLoading(false);
      setError(null);
      return;
    }

    const vault = getVaultContract(client, chainGenesisHash, address);
    if (!vault) {
      setAdminSchedules([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetch = async () => {
      setLoading(true);
      setError(null);
      try {
        const evmAddress = toH160(address);
        const idsResult = await vault.query.getAdminScheduleIds(evmAddress);
        const ids = idsResult.data;

        if (!ids || ids.length === 0) {
          if (!cancelled) {
            setAdminSchedules([]);
            setLoading(false);
          }
          return;
        }

        const schedulePromises = ids.map(async (id) => {
          const [scheduleResult, vestedResult, claimableResult] =
            await Promise.all([
              vault.query.getSchedule(id),
              vault.query.vestedAmount(id),
              vault.query.claimableAmount(id),
            ]);

          const s = scheduleResult.data;
          const vested = vestedResult.data;
          const claimable = claimableResult.data;
          const progress =
            s.totalAmount > BigInt(0)
              ? Number((vested * BigInt(10000)) / s.totalAmount) / 100
              : 0;

          return {
            id,
            beneficiary: s.beneficiary,
            totalAmount: s.totalAmount,
            released: s.released,
            startTime: s.startTime,
            cliffDuration: s.cliffDuration,
            vestingDuration: s.vestingDuration,
            revocable: s.revocable,
            revoked: s.revoked,
            label: s.label || `Vault Schedule #${Number(id) + 1}`,
            vested,
            claimable,
            progress,
            endTime: s.startTime + s.vestingDuration,
            cliffEndTime: s.startTime + s.cliffDuration,
          } satisfies VaultSchedule;
        });

        const results = await Promise.all(schedulePromises);
        if (!cancelled) setAdminSchedules(results);
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to fetch admin schedules";
          setError(message);
          console.error("Vault admin fetch error:", err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetch();
    return () => {
      cancelled = true;
    };
  }, [client, address, chainGenesisHash, fetchCount]);

  const revoke = useCallback(
    async (scheduleId: bigint): Promise<boolean> => {
      if (!client || !account?.address) return false;
      const vault = getVaultContract(client, chainGenesisHash);
      if (!vault) return false;

      const mapped = await ensureAccountMapped(
        client,
        account.address,
        sendTransactionAsync
      );
      if (!mapped) {
        toast.error("Account mapping required.");
        return false;
      }

      try {
        toast.info("Please sign the revoke transaction...");
        const extrinsic = vault.tx.revoke(scheduleId);
        await sendTransactionAsync({ extrinsic });
        toast.success("Schedule revoked. Unvested tokens returned.");
        refetch();
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to revoke";
        if (message.includes("Cancelled") || message.includes("Rejected")) {
          toast.info("Transaction cancelled.");
        } else {
          toast.error(`Revoke failed: ${message}`);
        }
        return false;
      }
    },
    [client, account?.address, chainGenesisHash, sendTransactionAsync, refetch]
  );

  const accelerate = useCallback(
    async (
      scheduleId: bigint,
      newVestingDuration: bigint
    ): Promise<boolean> => {
      if (!client || !account?.address) return false;
      const vault = getVaultContract(client, chainGenesisHash);
      if (!vault) return false;

      const mapped = await ensureAccountMapped(
        client,
        account.address,
        sendTransactionAsync
      );
      if (!mapped) {
        toast.error("Account mapping required.");
        return false;
      }

      try {
        toast.info("Please sign the accelerate transaction...");
        const extrinsic = vault.tx.accelerate(scheduleId, newVestingDuration);
        await sendTransactionAsync({ extrinsic });
        toast.success("Vesting accelerated!");
        refetch();
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to accelerate";
        if (message.includes("Cancelled") || message.includes("Rejected")) {
          toast.info("Transaction cancelled.");
        } else {
          toast.error(`Accelerate failed: ${message}`);
        }
        return false;
      }
    },
    [client, account?.address, chainGenesisHash, sendTransactionAsync, refetch]
  );

  return { adminSchedules, loading, error, revoke, accelerate, isPending, refetch };
}
