"use client";

import { useState, useEffect } from "react";
import {
  fetchVestingHistory,
  type VestingHistoryItem,
} from "@/lib/api/subscan";

export function useVestingHistory(
  address: string | undefined,
  networks: { subscanNetwork: string; subscanUrl: string }[]
) {
  const [history, setHistory] = useState<VestingHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Stable key for the networks array to use in the effect dependency
  const networksKey = networks.map((n) => n.subscanNetwork).join(",");

  useEffect(() => {
    if (!address || networks.length === 0) {
      setHistory([]);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const items = await fetchVestingHistory(networks, address);
        if (!cancelled) setHistory(items);
      } catch {
        if (!cancelled) setError("Failed to load vesting history");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, networksKey]);

  return { history, loading, error };
}
