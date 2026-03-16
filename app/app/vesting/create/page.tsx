"use client";

import { useState } from "react";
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
import { fromPlanck, toPlanck } from "@/lib/denominations";
import {
  durationToPerBlock,
  perBlockToDurationDays,
  perBlockToPerDay,
} from "@/lib/vesting-rates";

type DurationMode = "duration" | "rate";

export default function CreateVestedTransferPage() {
  const router = useRouter();

  const [recipient, setRecipient] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [durationMode, setDurationMode] = useState<DurationMode>("duration");
  const [durationDays, setDurationDays] = useState("");
  const [perBlockStr, setPerBlockStr] = useState("");
  const [useCustomStart, setUseCustomStart] = useState(false);
  const [customStartBlock, setCustomStartBlock] = useState("");

  const { account } = useAccount();
  useChain();
  const { client, loading: clientLoading } = useClient();
  const { symbol, denominations } = useChainToken(client);
  const vestingData = useVesting(client, account?.address);
  const { minVestedTransfer, loading: constsLoading } = useVestingConstants(client);
  const { transfer, isPending } = useVestedTransfer(client);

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
  const startingBlock = useCustomStart && customStartBlock
    ? parseInt(customStartBlock, 10)
    : vestingData.currentBlock;

  // Parse amount to planck
  const amountPlanck = amountStr ? toPlanck(amountStr, denom) : null;
  const amountBigint = amountPlanck ? BigInt(amountPlanck) : BigInt(0);

  // Calculate perBlock depending on mode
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
        computedDurationDays = perBlockToDurationDays(amountBigint, computedPerBlock);
      }
    }
  }

  const computedPerDay = computedPerBlock > BigInt(0)
    ? fromPlanck(perBlockToPerDay(computedPerBlock).toString(), denom)
    : "0";
  const computedPerBlockHuman = computedPerBlock > BigInt(0)
    ? fromPlanck(computedPerBlock.toString(), denom)
    : "0";

  // Validation
  const errors: Record<string, string> = {};

  if (recipient && (recipient.length < 46 || !/^[1-9A-HJ-NP-Za-km-z]+$/.test(recipient))) {
    errors.recipient = "Invalid SS58 address format";
  }

  if (amountPlanck && amountBigint < minVestedTransfer) {
    errors.amount = `Minimum ${minTransferHuman} ${symbol}`;
  }

  if (amountStr && !amountPlanck) {
    errors.amount = "Invalid amount";
  }

  if (durationMode === "duration" && durationDays && parseFloat(durationDays) <= 0) {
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

  const isValid =
    recipient.length >= 46 &&
    amountBigint >= minVestedTransfer &&
    computedPerBlock > BigInt(0) &&
    startingBlock > 0 &&
    Object.keys(errors).length === 0;

  const showPreview = amountBigint > BigInt(0) && computedPerBlock > BigInt(0);

  const handleSubmit = async () => {
    if (!isValid) return;

    const success = await transfer({
      target: recipient,
      locked: amountBigint,
      perBlock: computedPerBlock,
      startingBlock,
    });

    if (success) {
      router.push("/app/vesting");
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

      <Card className="shadow-card dark:shadow-card-dark mb-6">
        <CardContent className="p-6 space-y-6">
          {/* Recipient */}
          <div>
            <Label htmlFor="recipient">Recipient Address</Label>
            <Input
              id="recipient"
              placeholder="Enter SS58 address..."
              value={recipient}
              onChange={(e) => setRecipient(e.target.value.trim())}
              className="mt-1.5"
            />
            {errors.recipient && (
              <p className="text-sm text-destructive mt-1">{errors.recipient}</p>
            )}
          </div>

          {/* Amount */}
          <div>
            <Label htmlFor="amount">
              Total Amount ({symbol})
            </Label>
            <Input
              id="amount"
              type="text"
              inputMode="decimal"
              placeholder={`Min ${minTransferHuman} ${symbol}`}
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="mt-1.5"
            />
            {errors.amount && (
              <p className="text-sm text-destructive mt-1">{errors.amount}</p>
            )}
          </div>

          {/* Duration mode toggle */}
          <div>
            <Label>Vesting Schedule</Label>
            <div className="flex gap-2 mt-1.5 mb-3">
              <Button
                type="button"
                variant={durationMode === "duration" ? "default" : "outline"}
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
                  <p className="text-sm text-destructive mt-1">{errors.duration}</p>
                )}
              </div>
            ) : (
              <div>
                <Label htmlFor="perBlock">Per-Block Rate ({symbol})</Label>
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
                  <p className="text-sm text-destructive mt-1">{errors.rate}</p>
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
                  <p className="text-sm text-destructive mt-1">{errors.startBlock}</p>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Current block: #{vestingData.currentBlock.toLocaleString()}
              </p>
            )}
          </div>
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
                <p className="text-sm text-muted-foreground">Starting Block</p>
                <p className="font-medium">#{startingBlock.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Button
        className="w-full"
        size="lg"
        disabled={!isValid || isPending}
        onClick={handleSubmit}
      >
        {isPending ? "Submitting..." : "Create Vested Transfer"}
      </Button>
    </div>
  );
}
