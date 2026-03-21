export type VaultScheduleStatusType =
  | "revoked"
  | "pre-start"
  | "cliff-active"
  | "vesting"
  | "complete";

export function vaultScheduleStatus(
  startTime: bigint,
  cliffDuration: bigint,
  vestingDuration: bigint,
  revoked: boolean
): VaultScheduleStatusType {
  if (revoked) return "revoked";

  const now = BigInt(Math.floor(Date.now() / 1000));

  if (now < startTime) return "pre-start";
  if (cliffDuration > BigInt(0) && now < startTime + cliffDuration) return "cliff-active";
  if (now >= startTime + vestingDuration) return "complete";
  return "vesting";
}

export function formatVaultDate(timestampSeconds: bigint): Date {
  return new Date(Number(timestampSeconds) * 1000);
}

export function vaultTimeRemaining(endTime: bigint): string {
  const now = BigInt(Math.floor(Date.now() / 1000));
  if (now >= endTime) return "Complete";

  const remaining = Number(endTime - now);
  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);

  if (days === 0) return hours <= 0 ? "< 1h" : `${hours}h`;
  if (hours === 0) return `${days}d`;
  return `${days}d ${hours}h`;
}

export function vaultDailyRate(totalAmount: bigint, vestingDuration: bigint): bigint {
  if (vestingDuration <= BigInt(0)) return BigInt(0);
  return (totalAmount * BigInt(86400)) / vestingDuration;
}

export function formatVaultDateStr(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
