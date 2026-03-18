/**
 * Maps chain genesis hashes to Subscan network identifiers, CoinGecko IDs,
 * and chain metadata.
 *
 * Post Nov 2024 migration: the wallet connects to Asset Hub chains under the hood
 * (branded as "Polkadot" / "Kusama"), so the genesis hash from useChain() will be
 * the Asset Hub genesis hash. We map those to the correct Subscan/CoinGecko IDs.
 */

// Asset Hub genesis hashes (what the wallet actually connects to)
const POLKADOT_ASSET_HUB_GENESIS = "0x68d56f15f85d3136970ec16946040bc1752654e906147f7e43e9d539d7c3de2f";
const KUSAMA_ASSET_HUB_GENESIS = "0x48239ef607d7928874027a43a67689209727dfb3d3dc5e5b03a39bdc2eda771a";
const WESTEND_ASSET_HUB_GENESIS = "0x67f9723393ef76214df0118c34bbbd3dbebc8ed46a10973a8c969d48fe7598c9";
const PASEO_ASSET_HUB_GENESIS = "0xd6eec26135305a8ad257a20d003357284c8aa03d0bdb2b357ab0a22371e11ef2";

// Relay chain genesis hashes (kept for reference / backward compat)
const POLKADOT_GENESIS = "0x91b171bb158e2d3848fa23a9f1c25182fb8e20313b2c1eb49219da7a70ce90c3";
const KUSAMA_GENESIS = "0xb0a8d493285c2df73290dfb7e61f870f17b41801197a149ca93654499ea3dafe";

interface ChainInfo {
  /** Subscan subdomain for API proxy, e.g. "assethub-polkadot" */
  subscanNetwork: string;
  /** Subscan explorer base URL */
  subscanUrl: string;
  /** CoinGecko coin ID */
  coingeckoId: string;
  /** Display name for the chain */
  displayName: string;
  /** Whether this is a testnet */
  testnet: boolean;
}

const CHAIN_MAP: Record<string, ChainInfo> = {
  // Asset Hub entries (primary — wallet connects here)
  [POLKADOT_ASSET_HUB_GENESIS]: {
    subscanNetwork: "assethub-polkadot",
    subscanUrl: "https://assethub-polkadot.subscan.io",
    coingeckoId: "polkadot",
    displayName: "Polkadot Asset Hub",
    testnet: false,
  },
  [KUSAMA_ASSET_HUB_GENESIS]: {
    subscanNetwork: "assethub-kusama",
    subscanUrl: "https://assethub-kusama.subscan.io",
    coingeckoId: "kusama",
    displayName: "Kusama Asset Hub",
    testnet: false,
  },
  // Testnet Asset Hub entries
  [WESTEND_ASSET_HUB_GENESIS]: {
    subscanNetwork: "assethub-westend",
    subscanUrl: "https://assethub-westend.subscan.io",
    coingeckoId: "",
    displayName: "Westend Asset Hub",
    testnet: true,
  },
  [PASEO_ASSET_HUB_GENESIS]: {
    subscanNetwork: "assethub-paseo",
    subscanUrl: "https://assethub-paseo.subscan.io",
    coingeckoId: "",
    displayName: "Paseo Asset Hub",
    testnet: true,
  },
  // Relay chain entries (for backward compat if ever needed)
  [POLKADOT_GENESIS]: {
    subscanNetwork: "polkadot",
    subscanUrl: "https://polkadot.subscan.io",
    coingeckoId: "polkadot",
    displayName: "Polkadot",
    testnet: false,
  },
  [KUSAMA_GENESIS]: {
    subscanNetwork: "kusama",
    subscanUrl: "https://kusama.subscan.io",
    coingeckoId: "kusama",
    displayName: "Kusama",
    testnet: false,
  },
};

const DEFAULT_INFO: ChainInfo = {
  subscanNetwork: "assethub-polkadot",
  subscanUrl: "https://assethub-polkadot.subscan.io",
  coingeckoId: "polkadot",
  displayName: "Polkadot Asset Hub",
  testnet: false,
};

export function getChainInfo(genesisHash: string | undefined): ChainInfo {
  if (!genesisHash) return DEFAULT_INFO;
  return CHAIN_MAP[genesisHash] ?? DEFAULT_INFO;
}

/**
 * For vesting history, we need to query both the Asset Hub and relay chain
 * Subscans because vesting migrated from relay to Asset Hub in Nov 2024.
 * Returns an array of { subscanNetwork, subscanUrl } to query for history.
 */
export function getHistoryNetworks(genesisHash: string | undefined): {
  subscanNetwork: string;
  subscanUrl: string;
}[] {
  if (genesisHash === POLKADOT_ASSET_HUB_GENESIS || !genesisHash) {
    return [
      { subscanNetwork: "assethub-polkadot", subscanUrl: "https://assethub-polkadot.subscan.io" },
      { subscanNetwork: "polkadot", subscanUrl: "https://polkadot.subscan.io" },
    ];
  }
  if (genesisHash === KUSAMA_ASSET_HUB_GENESIS) {
    return [
      { subscanNetwork: "assethub-kusama", subscanUrl: "https://assethub-kusama.subscan.io" },
      { subscanNetwork: "kusama", subscanUrl: "https://kusama.subscan.io" },
    ];
  }
  if (genesisHash === WESTEND_ASSET_HUB_GENESIS) {
    return [
      { subscanNetwork: "assethub-westend", subscanUrl: "https://assethub-westend.subscan.io" },
    ];
  }
  if (genesisHash === PASEO_ASSET_HUB_GENESIS) {
    return [
      { subscanNetwork: "assethub-paseo", subscanUrl: "https://assethub-paseo.subscan.io" },
    ];
  }
  const info = CHAIN_MAP[genesisHash] ?? DEFAULT_INFO;
  return [{ subscanNetwork: info.subscanNetwork, subscanUrl: info.subscanUrl }];
}

/** Check if a chain is a testnet */
export function isTestnet(genesisHash: string | undefined): boolean {
  if (!genesisHash) return false;
  return CHAIN_MAP[genesisHash]?.testnet ?? false;
}
