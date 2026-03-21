"use client";

import { useState, useEffect, useCallback } from "react";
import type { DedotClient } from "dedot";
import { getVaultContract } from "@/lib/vault";
import type { VaultSchedule } from "./use-vault-schedules";

export interface VaultScheduleByIdData {
  schedule: VaultSchedule | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useVaultScheduleById(
  client: DedotClient | null,
  scheduleId: bigint | null,
  chainGenesisHash: string,
  callerAddress?: string
): VaultScheduleByIdData {
  const [schedule, setSchedule] = useState<VaultSchedule | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchCount, setFetchCount] = useState(0);

  const refetch = useCallback(() => {
    setFetchCount((c) => c + 1);
  }, []);

  useEffect(() => {
    if (!client || scheduleId === null) {
      setSchedule(null);
      setLoading(false);
      setError(null);
      return;
    }

    const vault = getVaultContract(client, chainGenesisHash, callerAddress);
    if (!vault) {
      setSchedule(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchSchedule = async () => {
      setLoading(true);
      setError(null);

      try {
        const [scheduleResult, vestedResult, claimableResult] =
          await Promise.all([
            vault.query.getSchedule(scheduleId),
            vault.query.vestedAmount(scheduleId),
            vault.query.claimableAmount(scheduleId),
          ]);

        if (cancelled) return;

        const s = scheduleResult.data;
        const vested = vestedResult.data;
        const claimable = claimableResult.data;

        // Check if schedule exists (beneficiary would be zero address if not)
        if (s.totalAmount === BigInt(0)) {
          setSchedule(null);
          setLoading(false);
          return;
        }

        const progress =
          s.totalAmount > BigInt(0)
            ? Number((vested * BigInt(10000)) / s.totalAmount) / 100
            : 0;

        setSchedule({
          id: scheduleId,
          beneficiary: s.beneficiary,
          totalAmount: s.totalAmount,
          released: s.released,
          startTime: s.startTime,
          cliffDuration: s.cliffDuration,
          vestingDuration: s.vestingDuration,
          revocable: s.revocable,
          revoked: s.revoked,
          label: s.label || `Vault Schedule #${Number(scheduleId) + 1}`,
          vested,
          claimable,
          progress,
          endTime: s.startTime + s.vestingDuration,
          cliffEndTime: s.startTime + s.cliffDuration,
        });
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to fetch vault schedule";
          setError(message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchSchedule();

    return () => {
      cancelled = true;
    };
  }, [client, scheduleId, chainGenesisHash, callerAddress, fetchCount]);

  return { schedule, loading, error, refetch };
}
