"use client";

import { useState, useEffect, useCallback } from "react";
import type { DedotClient } from "dedot";
import { getVaultContract, toH160 } from "@/lib/vault";

export interface VaultSchedule {
  id: bigint;
  beneficiary: string; // H160 EVM address
  totalAmount: bigint;
  released: bigint;
  startTime: bigint;
  cliffDuration: bigint;
  vestingDuration: bigint;
  revocable: boolean;
  revoked: boolean;
  label: string;
  vested: bigint;
  claimable: bigint;
  progress: number;
  endTime: bigint;
  cliffEndTime: bigint;
}

export interface VaultSchedulesData {
  schedules: VaultSchedule[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useVaultSchedules(
  client: DedotClient | null,
  address: string | undefined,
  chainGenesisHash: string
): VaultSchedulesData {
  const [schedules, setSchedules] = useState<VaultSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchCount, setFetchCount] = useState(0);

  const refetch = useCallback(() => {
    setFetchCount((c) => c + 1);
  }, []);

  useEffect(() => {
    if (!client || !address) {
      setSchedules([]);
      setLoading(false);
      setError(null);
      return;
    }

    const vault = getVaultContract(client, chainGenesisHash, address);
    if (!vault) {
      setSchedules([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchSchedules = async () => {
      setLoading(true);
      setError(null);

      try {
        const evmAddress = toH160(address);
        const idsResult = await vault.query.getScheduleIds(evmAddress);
        const ids = idsResult.data;

        if (!ids || ids.length === 0) {
          if (!cancelled) {
            setSchedules([]);
            setLoading(false);
          }
          return;
        }

        // Fetch all schedules and their vested/claimable amounts in parallel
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

        if (!cancelled) {
          setSchedules(results);
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to fetch vault schedules";
          setError(message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchSchedules();

    return () => {
      cancelled = true;
    };
  }, [client, address, chainGenesisHash, fetchCount]);

  return { schedules, loading, error, refetch };
}
