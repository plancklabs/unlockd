"use client";

import { useState, useEffect } from "react";
import { getChainInfo } from "@/lib/chain-utils";

export function useTokenPrice(genesisHash: string | undefined) {
  const [price, setPrice] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const coingeckoId = getChainInfo(genesisHash).coingeckoId;

  useEffect(() => {
    let cancelled = false;

    const fetchPrice = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/price?ids=${coingeckoId}`);
        const data = await res.json();
        if (!cancelled && data[coingeckoId]?.usd) {
          setPrice(data[coingeckoId].usd);
        }
      } catch {
        // Silently fail - price is non-critical
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchPrice();
    const interval = setInterval(fetchPrice, 60 * 1000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [coingeckoId]);

  return { price, loading };
}
