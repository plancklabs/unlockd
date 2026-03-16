"use client";

import { useState, useEffect } from "react";
import type { DedotClient } from "dedot";

export interface VestingConstants {
  minVestedTransfer: bigint;
  maxVestingSchedules: number;
  loading: boolean;
}

export function useVestingConstants(client: DedotClient | null): VestingConstants {
  const [minVestedTransfer, setMinVestedTransfer] = useState<bigint>(BigInt(0));
  const [maxVestingSchedules, setMaxVestingSchedules] = useState(28);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!client) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetch = async () => {
      setLoading(true);
      try {
        const minTransfer = client.consts.vesting.minVestedTransfer;
        const maxSchedules = client.consts.vesting.maxVestingSchedules;

        if (!cancelled) {
          setMinVestedTransfer(BigInt(minTransfer.toString()));
          setMaxVestingSchedules(Number(maxSchedules));
        }
      } catch (err) {
        console.error("Failed to fetch vesting constants:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetch();
    return () => {
      cancelled = true;
    };
  }, [client]);

  return { minVestedTransfer, maxVestingSchedules, loading };
}
