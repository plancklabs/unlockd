const STORAGE_PREFIX = "unlockd:labels";

function getKey(chainId: string, address: string): string {
  return `${STORAGE_PREFIX}:${chainId}:${address}`;
}

export function getScheduleLabels(
  chainId: string,
  address: string
): Record<number, string> {
  if (typeof window === "undefined") return {};
  try {
    const stored = localStorage.getItem(getKey(chainId, address));
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

export function setScheduleLabel(
  chainId: string,
  address: string,
  index: number,
  name: string
): void {
  if (typeof window === "undefined") return;
  const labels = getScheduleLabels(chainId, address);
  labels[index] = name;
  localStorage.setItem(getKey(chainId, address), JSON.stringify(labels));
}

export function getScheduleLabel(
  chainId: string,
  address: string,
  index: number
): string {
  const labels = getScheduleLabels(chainId, address);
  return labels[index] ?? `Vesting Schedule #${index + 1}`;
}
