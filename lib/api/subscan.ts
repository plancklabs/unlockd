export interface VestingHistoryItem {
  blockNumber: number;
  blockTimestamp: number;
  extrinsicIndex: string;
  extrinsicHash: string;
  success: boolean;
  date: Date;
  /** Amount unlocked in planck (from balances.Unlocked event) */
  unlockedPlanck: string | null;
  /** Which Subscan network this came from (e.g. "polkadot", "assethub-polkadot") */
  subscanNetwork: string;
  /** Base URL for linking to the explorer */
  subscanUrl: string;
}

interface SubscanExtrinsic {
  block_num: number;
  block_timestamp: number;
  extrinsic_index: string;
  extrinsic_hash: string;
  success: boolean;
}

interface SubscanEventParam {
  name: string;
  value: string;
  type: string;
  type_name: string;
}

interface SubscanEvent {
  module_id: string;
  event_id: string;
  params: string; // JSON-encoded array of SubscanEventParam
}

/**
 * Fetch the balances.Unlocked amount from a single extrinsic's events.
 */
async function fetchUnlockedAmount(
  network: string,
  extrinsicIndex: string
): Promise<string | null> {
  try {
    const res = await fetch(`/api/subscan/${network}/scan/extrinsic`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ extrinsic_index: extrinsicIndex }),
    });
    const data = await res.json();
    if (data.code !== 0 || !data.data?.event) return null;

    for (const evt of data.data.event as SubscanEvent[]) {
      if (evt.module_id === "balances" && evt.event_id === "Unlocked") {
        const params: SubscanEventParam[] = JSON.parse(evt.params);
        const amountParam = params.find((p) => p.name === "amount");
        if (amountParam) return amountParam.value;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchFromNetwork(
  network: string,
  subscanUrl: string,
  address: string,
  options?: { page?: number; row?: number }
): Promise<VestingHistoryItem[]> {
  try {
    const res = await fetch(`/api/subscan/${network}/v2/scan/extrinsics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        module: "vesting",
        call: "vest",
        address,
        page: options?.page ?? 0,
        row: options?.row ?? 25,
      }),
    });

    const data = await res.json();

    if (data.code !== 0 || !data.data?.extrinsics) {
      return [];
    }

    const extrinsics: SubscanExtrinsic[] = data.data.extrinsics;

    // Fetch unlocked amounts for each extrinsic in parallel
    const items = await Promise.all(
      extrinsics.map(async (ext) => {
        const unlockedPlanck = await fetchUnlockedAmount(
          network,
          ext.extrinsic_index
        );
        return {
          blockNumber: ext.block_num,
          blockTimestamp: ext.block_timestamp,
          extrinsicIndex: ext.extrinsic_index,
          extrinsicHash: ext.extrinsic_hash,
          success: ext.success,
          date: new Date(ext.block_timestamp * 1000),
          unlockedPlanck,
          subscanNetwork: network,
          subscanUrl,
        };
      })
    );

    return items;
  } catch {
    return [];
  }
}

/**
 * Fetches vesting claim history from multiple Subscan networks
 * (e.g. both Asset Hub and relay chain) and merges results.
 */
export async function fetchVestingHistory(
  networks: { subscanNetwork: string; subscanUrl: string }[],
  address: string,
  options?: { page?: number; row?: number }
): Promise<VestingHistoryItem[]> {
  const results = await Promise.all(
    networks.map((n) =>
      fetchFromNetwork(n.subscanNetwork, n.subscanUrl, address, options)
    )
  );

  const all = results.flat();

  // Deduplicate by extrinsic hash
  const seen = new Set<string>();
  const unique = all.filter((item) => {
    if (seen.has(item.extrinsicHash)) return false;
    seen.add(item.extrinsicHash);
    return true;
  });

  // Sort by timestamp descending (newest first)
  unique.sort((a, b) => b.blockTimestamp - a.blockTimestamp);

  return unique;
}
