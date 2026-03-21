"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAccount, useChain } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConnectPrompt } from "@/components/app/connect-prompt";
import { FormPageSkeleton } from "@/components/app/vesting-skeleton";

import { useClient } from "@/context/client";
import { useChainToken } from "@/hooks/use-chain-token";
import { useVesting } from "@/hooks/use-vesting";
import { useVestingConstants } from "@/hooks/use-vesting-constants";
import { useVestedTransfer } from "@/hooks/use-vested-transfer";
import { useVaultCreate } from "@/hooks/use-vault-create";
import { fromPlanck, toPlanck } from "@/lib/denominations";
import { hasVaultOnChain } from "@/lib/vault";
import {
  durationToPerBlock,
  perBlockToDurationDays,
  perBlockToPerDay,
} from "@/lib/vesting-rates";

type DurationMode = "duration" | "rate";
type CreateType = "native" | "vault";

export default function CreateVestedTransferPage() {
  const router = useRouter();

  const [recipient, setRecipient] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [durationMode, setDurationMode] = useState<DurationMode>("duration");
  const [durationDays, setDurationDays] = useState("");
  const [perBlockStr, setPerBlockStr] = useState("");
  const [useCustomStart, setUseCustomStart] = useState(false);
  const [customStartBlock, setCustomStartBlock] = useState("");

  // Vault-specific fields
  const [createType, setCreateType] = useState<CreateType>("native");
  const [cliffDays, setCliffDays] = useState("");
  const [revocable, setRevocable] = useState(false);
  const [useCustomVaultStart, setUseCustomVaultStart] = useState(false);
  const [customVaultStartDate, setCustomVaultStartDate] = useState("");
  const [vaultLabel, setVaultLabel] = useState("");

  const { account } = useAccount();
  const { chain } = useChain();
  const { client, loading: clientLoading } = useClient();
  const { symbol, denominations } = useChainToken(client);
  const vestingData = useVesting(client, account?.address);
  const { minVestedTransfer, loading: constsLoading } =
    useVestingConstants(client);
  const { transfer, isPending } = useVestedTransfer(client);
  const chainId = chain?.genesisHash ?? "";
  const vaultEnabled = hasVaultOnChain(chainId);

  // Reset to native if vault not available on current chain
  useEffect(() => {
    if (!vaultEnabled) setCreateType("native");
  }, [vaultEnabled]);

  const { createSchedule, isPending: vaultPending } = useVaultCreate(
    client,
    chainId
  );

  if (!account) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <ConnectPrompt />
      </div>
    );
  }

  if (clientLoading || vestingData.loading || constsLoading) {
    return (
      <div className="container py-8 md:py-12 mx-auto max-w-2xl">
        <FormPageSkeleton />
      </div>
    );
  }

  const denom = denominations[0];
  const minTransferHuman = fromPlanck(minVestedTransfer.toString(), denom);
  const startingBlock =
    useCustomStart && customStartBlock
      ? parseInt(customStartBlock, 10)
      : vestingData.currentBlock;

  // Parse amount to planck
  const amountPlanck = amountStr ? toPlanck(amountStr, denom) : null;
  const amountBigint = amountPlanck ? BigInt(amountPlanck) : BigInt(0);

  // === NATIVE FORM LOGIC ===
  let computedPerBlock = BigInt(0);
  let computedDurationDays = 0;

  if (durationMode === "duration") {
    const days = parseFloat(durationDays);
    if (days > 0 && amountBigint > BigInt(0)) {
      computedPerBlock = durationToPerBlock(amountBigint, days);
      computedDurationDays = days;
    }
  } else {
    const pbPlanck = perBlockStr ? toPlanck(perBlockStr, denom) : null;
    if (pbPlanck) {
      computedPerBlock = BigInt(pbPlanck);
      if (computedPerBlock > BigInt(0) && amountBigint > BigInt(0)) {
        computedDurationDays = perBlockToDurationDays(
          amountBigint,
          computedPerBlock
        );
      }
    }
  }

  const computedPerDay =
    computedPerBlock > BigInt(0)
      ? fromPlanck(perBlockToPerDay(computedPerBlock).toString(), denom)
      : "0";
  const computedPerBlockHuman =
    computedPerBlock > BigInt(0)
      ? fromPlanck(computedPerBlock.toString(), denom)
      : "0";

  // === VAULT FORM LOGIC ===
  const vaultDurationDaysNum = parseFloat(durationDays);
  const vaultCliffDaysNum = parseFloat(cliffDays) || 0;
  const vaultDurationSeconds =
    vaultDurationDaysNum > 0
      ? BigInt(Math.floor(vaultDurationDaysNum * 86400))
      : BigInt(0);
  const vaultCliffSeconds =
    vaultCliffDaysNum > 0
      ? BigInt(Math.floor(vaultCliffDaysNum * 86400))
      : BigInt(0);
  const vaultStartTime: bigint =
    useCustomVaultStart && customVaultStartDate
      ? BigInt(Math.floor(new Date(customVaultStartDate).getTime() / 1000))
      : BigInt(0);
  const vaultDailyRate =
    vaultDurationSeconds > BigInt(0) && amountBigint > BigInt(0)
      ? fromPlanck(
          ((amountBigint * BigInt(86400)) / vaultDurationSeconds).toString(),
          denom
        )
      : "0";

  // Validation
  const errors: Record<string, string> = {};

  if (
    recipient &&
    (recipient.length < 46 || !/^[1-9A-HJ-NP-Za-km-z]+$/.test(recipient))
  ) {
    errors.recipient = "Invalid SS58 address format";
  }

  if (createType === "native") {
    if (amountPlanck && amountBigint < minVestedTransfer) {
      errors.amount = `Minimum ${minTransferHuman} ${symbol}`;
    }
    if (amountStr && !amountPlanck) {
      errors.amount = "Invalid amount";
    }
    if (
      durationMode === "duration" &&
      durationDays &&
      parseFloat(durationDays) <= 0
    ) {
      errors.duration = "Duration must be positive";
    }
    if (durationMode === "rate" && perBlockStr) {
      const pbPlanck = toPlanck(perBlockStr, denom);
      if (!pbPlanck || BigInt(pbPlanck) <= BigInt(0)) {
        errors.rate = "Per-block rate must be positive";
      }
    }
    if (useCustomStart && customStartBlock) {
      const parsed = parseInt(customStartBlock, 10);
      if (isNaN(parsed) || parsed <= 0) {
        errors.startBlock = "Invalid block number";
      }
    }
  } else {
    // vault validation
    if (amountStr && !amountPlanck) {
      errors.amount = "Invalid amount";
    }
    if (durationDays && vaultDurationDaysNum <= 0) {
      errors.duration = "Duration must be positive";
    }
    if (cliffDays && vaultCliffDaysNum < 0) {
      errors.cliff = "Cliff cannot be negative";
    }
    if (vaultCliffDaysNum > 0 && vaultCliffDaysNum >= vaultDurationDaysNum) {
      errors.cliff = "Cliff must be less than vesting duration";
    }
    if (
      useCustomVaultStart &&
      customVaultStartDate &&
      new Date(customVaultStartDate).getTime() <= Date.now()
    ) {
      errors.startTime = "Start time must be in the future";
    }
  }

  const nativeIsValid =
    createType === "native" &&
    recipient.length >= 46 &&
    amountBigint >= minVestedTransfer &&
    computedPerBlock > BigInt(0) &&
    startingBlock > 0 &&
    Object.keys(errors).length === 0;

  const vaultIsValid =
    createType === "vault" &&
    recipient.length >= 46 &&
    amountBigint > BigInt(0) &&
    vaultDurationSeconds > BigInt(0) &&
    Object.keys(errors).length === 0;

  const isValid = createType === "native" ? nativeIsValid : vaultIsValid;
  const showPreview =
    amountBigint > BigInt(0) &&
    (createType === "native"
      ? computedPerBlock > BigInt(0)
      : vaultDurationSeconds > BigInt(0));

  const handleSubmit = async () => {
    if (!isValid) return;

    if (createType === "native") {
      const success = await transfer({
        target: recipient,
        locked: amountBigint,
        perBlock: computedPerBlock,
        startingBlock,
      });
      if (success) router.push("/app/vesting");
    } else {
      const success = await createSchedule({
        beneficiary: recipient,
        cliffDuration: vaultCliffSeconds,
        vestingDuration: vaultDurationSeconds,
        revocable,
        startTime: vaultStartTime,
        label: vaultLabel || "Vault Schedule",
        value: amountBigint,
      });
      if (success) router.push("/app/vesting");
    }
  };

  return (
    <div className="container py-8 md:py-12 mx-auto max-w-2xl">
      <Link
        href="/app/vesting"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Schedules
      </Link>

      <h1 className="text-2xl md:text-3xl font-bold mb-6">
        Create Vested Transfer
      </h1>

      {/* Type selector */}
      {vaultEnabled && (
        <div className="flex gap-2 mb-6">
          <Button
            type="button"
            variant={createType === "native" ? "default" : "outline"}
            onClick={() => setCreateType("native")}
          >
            Native Pallet
          </Button>
          <Button
            type="button"
            variant={createType === "vault" ? "default" : "outline"}
            onClick={() => setCreateType("vault")}
          >
            Vault Contract
          </Button>
        </div>
      )}

      <Card className="shadow-card dark:shadow-card-dark mb-6">
        <CardContent className="p-6 space-y-6">
          {/* Recipient — shared */}
          <div>
            <Label htmlFor="recipient">
              {createType === "vault" ? "Beneficiary Address" : "Recipient Address"}
            </Label>
            <Input
              id="recipient"
              placeholder="Enter SS58 address..."
              value={recipient}
              onChange={(e) => setRecipient(e.target.value.trim())}
              className="mt-1.5"
            />
            {errors.recipient && (
              <p className="text-sm text-destructive mt-1">
                {errors.recipient}
              </p>
            )}
          </div>

          {/* Amount — shared */}
          <div>
            <Label htmlFor="amount">Total Amount ({symbol})</Label>
            <Input
              id="amount"
              type="text"
              inputMode="decimal"
              placeholder={
                createType === "native"
                  ? `Min ${minTransferHuman} ${symbol}`
                  : `Amount in ${symbol}`
              }
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="mt-1.5"
            />
            {errors.amount && (
              <p className="text-sm text-destructive mt-1">{errors.amount}</p>
            )}
          </div>

          {createType === "native" ? (
            <>
              {/* Duration mode toggle */}
              <div>
                <Label>Vesting Schedule</Label>
                <div className="flex gap-2 mt-1.5 mb-3">
                  <Button
                    type="button"
                    variant={
                      durationMode === "duration" ? "default" : "outline"
                    }
                    size="sm"
                    onClick={() => setDurationMode("duration")}
                  >
                    Duration
                  </Button>
                  <Button
                    type="button"
                    variant={durationMode === "rate" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setDurationMode("rate")}
                  >
                    Per-Block Rate
                  </Button>
                </div>

                {durationMode === "duration" ? (
                  <div>
                    <Label htmlFor="duration">Duration (days)</Label>
                    <Input
                      id="duration"
                      type="text"
                      inputMode="decimal"
                      placeholder="e.g. 365"
                      value={durationDays}
                      onChange={(e) => setDurationDays(e.target.value)}
                      className="mt-1.5"
                    />
                    {errors.duration && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.duration}
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="perBlock">
                      Per-Block Rate ({symbol})
                    </Label>
                    <Input
                      id="perBlock"
                      type="text"
                      inputMode="decimal"
                      placeholder={`Amount of ${symbol} per block`}
                      value={perBlockStr}
                      onChange={(e) => setPerBlockStr(e.target.value)}
                      className="mt-1.5"
                    />
                    {errors.rate && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.rate}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Starting block */}
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <Label>Starting Block</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-xs h-6"
                    onClick={() => setUseCustomStart(!useCustomStart)}
                  >
                    {useCustomStart ? "Use current" : "Set custom"}
                  </Button>
                </div>
                {useCustomStart ? (
                  <>
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder={`Current: ${vestingData.currentBlock}`}
                      value={customStartBlock}
                      onChange={(e) => setCustomStartBlock(e.target.value)}
                    />
                    {errors.startBlock && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.startBlock}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Current block: #
                    {vestingData.currentBlock.toLocaleString()}
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Vault form */}
              <div>
                <Label htmlFor="vaultDuration">
                  Vesting Duration (days)
                </Label>
                <Input
                  id="vaultDuration"
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 365"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                  className="mt-1.5"
                />
                {errors.duration && (
                  <p className="text-sm text-destructive mt-1">
                    {errors.duration}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="cliffDays">
                  Cliff Duration (days)
                </Label>
                <Input
                  id="cliffDays"
                  type="text"
                  inputMode="decimal"
                  placeholder="0 for no cliff"
                  value={cliffDays}
                  onChange={(e) => setCliffDays(e.target.value)}
                  className="mt-1.5"
                />
                {errors.cliff && (
                  <p className="text-sm text-destructive mt-1">
                    {errors.cliff}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <Label htmlFor="revocable">Revocable</Label>
                <button
                  id="revocable"
                  type="button"
                  role="switch"
                  aria-checked={revocable}
                  onClick={() => setRevocable(!revocable)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${revocable ? "bg-primary" : "bg-muted"}`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition-transform ${revocable ? "translate-x-5" : "translate-x-0"}`}
                  />
                </button>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <Label>Start Time</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-xs h-6"
                    onClick={() =>
                      setUseCustomVaultStart(!useCustomVaultStart)
                    }
                  >
                    {useCustomVaultStart ? "Use now" : "Set future date"}
                  </Button>
                </div>
                {useCustomVaultStart ? (
                  <>
                    <Input
                      type="datetime-local"
                      value={customVaultStartDate}
                      onChange={(e) => setCustomVaultStartDate(e.target.value)}
                    />
                    {errors.startTime && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.startTime}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Starts immediately
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="vaultLabel">Label</Label>
                <Input
                  id="vaultLabel"
                  type="text"
                  placeholder="e.g. Team Allocation"
                  value={vaultLabel}
                  onChange={(e) => setVaultLabel(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Live Preview */}
      {showPreview && (
        <Card className="shadow-card dark:shadow-card-dark border-primary/30 mb-6">
          <CardHeader>
            <CardTitle className="text-base">Schedule Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Total Locked</p>
                <p className="font-medium">
                  {fromPlanck(amountBigint.toString(), denom)} {symbol}
                </p>
              </div>
              {createType === "native" ? (
                <>
                  <div>
                    <p className="text-sm text-muted-foreground">Per Block</p>
                    <p className="font-medium">
                      {computedPerBlockHuman} {symbol}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Per Day</p>
                    <p className="font-medium">
                      {computedPerDay} {symbol}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Duration</p>
                    <p className="font-medium">
                      {computedDurationDays > 0
                        ? `~${Math.round(computedDurationDays)} days`
                        : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Starting Block
                    </p>
                    <p className="font-medium">
                      #{startingBlock.toLocaleString()}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-sm text-muted-foreground">Daily Rate</p>
                    <p className="font-medium">
                      {vaultDailyRate} {symbol}/day
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Duration</p>
                    <p className="font-medium">
                      {vaultDurationDaysNum > 0
                        ? `${Math.round(vaultDurationDaysNum)} days`
                        : "—"}
                    </p>
                  </div>
                  {vaultCliffDaysNum > 0 && (
                    <div>
                      <p className="text-sm text-muted-foreground">Cliff</p>
                      <p className="font-medium">
                        {Math.round(vaultCliffDaysNum)} days
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-muted-foreground">Revocable</p>
                    <p className="font-medium">{revocable ? "Yes" : "No"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Start</p>
                    <p className="font-medium">
                      {useCustomVaultStart && customVaultStartDate
                        ? new Date(customVaultStartDate).toLocaleDateString()
                        : "Now"}
                    </p>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Button
        className="w-full"
        size="lg"
        disabled={!isValid || isPending || vaultPending}
        onClick={handleSubmit}
      >
        {isPending || vaultPending
          ? "Submitting..."
          : createType === "native"
            ? "Create Vested Transfer"
            : "Create Vault Schedule"}
      </Button>
    </div>
  );
}
