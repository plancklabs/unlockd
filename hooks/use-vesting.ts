"use client";

import { useState, useEffect, useCallback } from "react";
import type { DedotClient } from "dedot";

const BLOCK_TIME_MS = 6000;

export interface CalculatedVesting {
  index: number;
  locked: bigint;
  perBlock: bigint;
  startingBlock: number;
  /** Total amount that has vested by the linear schedule (perBlock * elapsed) */
  unlocked: bigint;
  /** Amount still locked by the schedule (locked - unlocked) */
  remaining: bigint;
  endBlock: number;
  progress: number;
  estimatedEndDate: Date;
}

export interface VestingData {
  schedules: CalculatedVesting[];
  /** Original total locked amount across all schedules */
  totalLocked: bigint;
  /** Total amount that has vested by schedule (cumulative, includes already claimed) */
  totalUnlocked: bigint;
  /** Amount still locked across all schedules */
  totalRemaining: bigint;
  /**
   * Amount the user can actually claim right now via vest().
   * This is: account.frozen - sum(remaining for each schedule)
   * It excludes tokens already claimed in previous vest() calls.
   */
  claimable: bigint;
  overallProgress: number;
  currentBlock: number;
  balance: { free: bigint; reserved: bigint; frozen: bigint };
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useVesting(
  client: DedotClient | null,
  address: string | undefined
): VestingData {
  const [schedules, setSchedules] = useState<CalculatedVesting[]>([]);
  const [currentBlock, setCurrentBlock] = useState(0);
  const [balance, setBalance] = useState({ free: BigInt(0), reserved: BigInt(0), frozen: BigInt(0) });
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

    let cancelled = false;

    const fetchVesting = async () => {
      setLoading(true);
      setError(null);

      try {
        // Query vesting and balance from Asset Hub, but use relay chain block number
        // since vesting schedules track against relay chain blocks (not parachain blocks).
        const [vestingResult, relayBlockNumber, accountInfo] = await Promise.all([
          client.query.vesting.vesting(address),
          client.query.parachainSystem.lastRelayChainBlockNumber(),
          client.query.system.account(address),
        ]);

        if (cancelled) return;

        const block = Number(relayBlockNumber);
        setCurrentBlock(block);

        setBalance({
          free: BigInt(accountInfo.data.free.toString()),
          reserved: BigInt(accountInfo.data.reserved.toString()),
          frozen: BigInt(accountInfo.data.frozen.toString()),
        });

        if (!vestingResult || (Array.isArray(vestingResult) && vestingResult.length === 0)) {
          setSchedules([]);
          setLoading(false);
          return;
        }

        const calculated: CalculatedVesting[] = vestingResult.map(
          (schedule, index) => {
            const locked = BigInt(schedule.locked.toString());
            const perBlock = BigInt(schedule.perBlock.toString());
            const startingBlock = Number(schedule.startingBlock);

            const elapsed = Math.max(0, block - startingBlock);
            const unlocked =
              perBlock * BigInt(elapsed) > locked
                ? locked
                : perBlock * BigInt(elapsed);
            const remaining = locked - unlocked;

            const blocksTotal =
              perBlock > BigInt(0)
                ? Number(
                    (locked + perBlock - BigInt(1)) / perBlock
                  )
                : 0;
            const endBlock = startingBlock + blocksTotal;

            const progress =
              locked > BigInt(0)
                ? Number((unlocked * BigInt(10000)) / locked) / 100
                : 100;

            const blocksUntilEnd = Math.max(0, endBlock - block);
            const estimatedEndDate = new Date(
              Date.now() + blocksUntilEnd * BLOCK_TIME_MS
            );

            return {
              index,
              locked,
              perBlock,
              startingBlock,
              unlocked,
              remaining,
              endBlock,
              progress,
              estimatedEndDate,
            };
          }
        );

        setSchedules(calculated);
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : "Failed to fetch vesting data";
          if (message.includes("vesting")) {
            setError("Vesting pallet is not available on this chain.");
          } else {
            setError(message);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchVesting();

    return () => {
      cancelled = true;
    };
  }, [client, address, fetchCount]);

  const totalLocked = schedules.reduce((sum, s) => sum + s.locked, BigInt(0));
  const totalUnlocked = schedules.reduce(
    (sum, s) => sum + s.unlocked,
    BigInt(0)
  );
  const totalRemaining = schedules.reduce(
    (sum, s) => sum + s.remaining,
    BigInt(0)
  );
  const overallProgress =
    totalLocked > BigInt(0)
      ? Number((totalUnlocked * BigInt(10000)) / totalLocked) / 100
      : 0;

  // Claimable = frozen - totalRemaining
  // This is how much can be freed by calling vest():
  // vest() sets frozen = sum(currently_locked) for all schedules.
  // So claimable = current_frozen - sum(currently_locked) = frozen - totalRemaining
  const frozen = balance.frozen;
  const claimable = frozen > totalRemaining ? frozen - totalRemaining : BigInt(0);

  return {
    schedules,
    totalLocked,
    totalUnlocked,
    totalRemaining,
    claimable,
    overallProgress,
    currentBlock,
    balance,
    loading,
    error,
    refetch,
  };
}
