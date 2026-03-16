/** Block time constants for Polkadot relay chain (6 second blocks) */
export const BLOCK_TIME_MS = 6000;
export const BLOCKS_PER_HOUR = 600;
export const BLOCKS_PER_DAY = 14400;

/** Convert a per-block planck rate to a per-day planck rate */
export function perBlockToPerDay(perBlockPlanck: bigint): bigint {
  return perBlockPlanck * BigInt(BLOCKS_PER_DAY);
}

/** Convert a per-block planck rate to a per-hour planck rate */
export function perBlockToPerHour(perBlockPlanck: bigint): bigint {
  return perBlockPlanck * BigInt(BLOCKS_PER_HOUR);
}

/** Convert a block count to a human-readable time remaining string */
export function blocksToTimeRemaining(blocks: number): string {
  if (blocks <= 0) return "Complete";
  const hours = blocks / BLOCKS_PER_HOUR;
  if (hours < 1) return "< 1h";
  const days = Math.floor(hours / 24);
  const remainingHours = Math.floor(hours % 24);
  if (days === 0) return `${remainingHours}h`;
  if (remainingHours === 0) return `${days}d`;
  return `${days}d ${remainingHours}h`;
}

/** Get raw float days remaining from a block count */
export function daysRemainingFromBlocks(blocks: number): number {
  return blocks / BLOCKS_PER_DAY;
}

/** Convert a total locked amount + duration in days to a per-block rate */
export function durationToPerBlock(lockedPlanck: bigint, durationDays: number): bigint {
  const totalBlocks = BigInt(Math.floor(durationDays * BLOCKS_PER_DAY));
  if (totalBlocks <= BigInt(0)) return BigInt(0);
  return lockedPlanck / totalBlocks;
}

/** Convert locked amount + per-block rate to duration in days */
export function perBlockToDurationDays(lockedPlanck: bigint, perBlockPlanck: bigint): number {
  if (perBlockPlanck <= BigInt(0)) return 0;
  const totalBlocks = Number((lockedPlanck + perBlockPlanck - BigInt(1)) / perBlockPlanck);
  return totalBlocks / BLOCKS_PER_DAY;
}

/** Deterministic color palette for visual schedule differentiation */
const SCHEDULE_COLORS = [
  "#7B3FE4", // primary purple
  "#3B82F6", // blue
  "#10B981", // emerald
  "#F59E0B", // amber
  "#EF4444", // red
  "#8B5CF6", // violet
  "#06B6D4", // cyan
  "#F97316", // orange
  "#EC4899", // pink
  "#14B8A6", // teal
];

export function getScheduleColor(index: number): string {
  return SCHEDULE_COLORS[index % SCHEDULE_COLORS.length];
}

export interface ScheduleInput {
  locked: bigint;
  perBlock: bigint;
  startingBlock: number;
}

export interface MergedScheduleResult {
  locked: bigint;
  perBlock: bigint;
  startingBlock: number;
  endBlock: number;
}

/** Replicate on-chain merge logic for preview */
export function calculateMergedSchedule(
  s1: ScheduleInput,
  s2: ScheduleInput,
  currentBlock: number
): MergedScheduleResult {
  const s1EndBlock = s1.perBlock > BigInt(0)
    ? s1.startingBlock + Number((s1.locked + s1.perBlock - BigInt(1)) / s1.perBlock)
    : s1.startingBlock;
  const s2EndBlock = s2.perBlock > BigInt(0)
    ? s2.startingBlock + Number((s2.locked + s2.perBlock - BigInt(1)) / s2.perBlock)
    : s2.startingBlock;

  const startingBlock = Math.max(s1.startingBlock, s2.startingBlock, currentBlock);
  const endBlock = Math.max(s1EndBlock, s2EndBlock);

  // Calculate remaining locked at startingBlock for each schedule
  const s1Elapsed = Math.max(0, startingBlock - s1.startingBlock);
  const s1Unlocked = s1.perBlock * BigInt(s1Elapsed) > s1.locked ? s1.locked : s1.perBlock * BigInt(s1Elapsed);
  const s1Remaining = s1.locked - s1Unlocked;

  const s2Elapsed = Math.max(0, startingBlock - s2.startingBlock);
  const s2Unlocked = s2.perBlock * BigInt(s2Elapsed) > s2.locked ? s2.locked : s2.perBlock * BigInt(s2Elapsed);
  const s2Remaining = s2.locked - s2Unlocked;

  const locked = s1Remaining + s2Remaining;
  const duration = BigInt(Math.max(1, endBlock - startingBlock));
  const perBlock = locked / duration;

  return { locked, perBlock, startingBlock, endBlock };
}
