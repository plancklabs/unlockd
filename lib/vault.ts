import { Contract, toEvmAddress } from "dedot/contracts";
import type { DedotClient } from "dedot";
import type { VestingVaultContractApi } from "@/contracts/vesting-vault/vesting-vault";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const vaultMetadata = require("@/contracts/out/VestingVault.abi.json");

// Deployed contract addresses per chain (genesis hash → contract address)
const VAULT_ADDRESSES: Record<string, string> = {
  // Westend Asset Hub
  "0x67f9723393ef76214df0118c34bbbd3dbebc8ed46a10973a8c969d48fe7598c9":
    "0x64963e043748e8e789ae3e54a9d86ea4715bbc2c",
};

export function getVaultContract(
  client: DedotClient,
  chainGenesisHash: string,
  callerAddress?: string
): Contract<VestingVaultContractApi> | null {
  const address = VAULT_ADDRESSES[chainGenesisHash];
  if (!address) return null;
  return new Contract<VestingVaultContractApi>(
    client,
    vaultMetadata,
    address as `0x${string}`,
    callerAddress ? { defaultCaller: callerAddress } : undefined
  );
}

export function hasVaultOnChain(chainGenesisHash: string): boolean {
  return chainGenesisHash in VAULT_ADDRESSES;
}

/**
 * Convert a Substrate SS58 address to an EVM H160 address.
 * pallet-revive contract APIs expect H160, but wallet extensions provide SS58.
 */
export function toH160(ss58Address: string): `0x${string}` {
  return toEvmAddress(ss58Address) as `0x${string}`;
}

/**
 * Check if a Substrate account is mapped to an EVM address on this chain.
 */
export async function checkAccountMapped(
  client: DedotClient,
  ss58Address: string
): Promise<boolean | null> {
  try {
    const evmAddr = toH160(ss58Address);
    const mapped = await client.query.revive.originalAccount(evmAddr);
    return !!mapped;
  } catch {
    return null; // revive pallet not available on this chain
  }
}

/**
 * Ensure account is mapped before a contract write operation.
 * Returns true if already mapped or mapping succeeded, false if failed.
 */
export async function ensureAccountMapped(
  client: DedotClient,
  ss58Address: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sendTx: (...args: any[]) => Promise<any>
): Promise<boolean> {
  const mapped = await checkAccountMapped(client, ss58Address);
  if (mapped === null) return false;
  if (mapped) return true;

  try {
    const extrinsic = client.tx.revive.mapAccount();
    await sendTx({ extrinsic });
    return true;
  } catch {
    return false;
  }
}
