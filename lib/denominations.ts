export interface Denomination {
  label: string;
  multiplier: bigint;
  maxDecimals: number;
}

export function getDenominations(
  symbol: string,
  chainDecimals: number
): Denomination[] {
  const denoms: Denomination[] = [
    {
      label: symbol,
      multiplier: BigInt(10) ** BigInt(chainDecimals),
      maxDecimals: chainDecimals,
    },
  ];

  if (chainDecimals >= 3) {
    denoms.push({
      label: `m${symbol}`,
      multiplier: BigInt(10) ** BigInt(chainDecimals - 3),
      maxDecimals: chainDecimals - 3,
    });
  }

  denoms.push({
    label: "planck",
    multiplier: BigInt(1),
    maxDecimals: 0,
  });

  return denoms;
}

export function toPlanck(
  humanValue: string,
  denom: Denomination
): string | null {
  if (!humanValue || humanValue.trim() === "") return null;

  const trimmed = humanValue.trim();

  if (!/^\d*\.?\d*$/.test(trimmed) || trimmed === ".") return null;

  const parts = trimmed.split(".");
  const intPart = parts[0] || "0";
  const fracPart = parts[1] || "";

  if (fracPart.length > denom.maxDecimals) return null;

  const paddedFrac = fracPart.padEnd(denom.maxDecimals, "0");
  const combined = intPart + paddedFrac;
  const planck = BigInt(combined);

  if (denom.multiplier === BigInt(1)) {
    return planck.toString();
  }

  return planck.toString();
}

export function fromPlanck(planckValue: string, denom: Denomination): string {
  if (!planckValue) return "0";

  try {
    const value = BigInt(planckValue);
    if (denom.multiplier === BigInt(1)) return value.toString();

    const divisor = denom.multiplier;
    const intPart = value / divisor;
    const remainder = value % divisor;

    if (remainder === BigInt(0)) return intPart.toString();

    const fracStr = remainder.toString().padStart(denom.maxDecimals, "0");
    const trimmed = fracStr.replace(/0+$/, "");
    return `${intPart}.${trimmed}`;
  } catch {
    return "0";
  }
}
