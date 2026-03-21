"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, AlertCircle, Shield, Clock } from "lucide-react";
import { useAccount, useChain } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CircularProgress } from "@/components/app/circular-progress";
import { ConnectPrompt } from "@/components/app/connect-prompt";
import { VaultDetailSkeleton } from "@/components/app/vesting-skeleton";

import { useClient } from "@/context/client";
import { useChainToken } from "@/hooks/use-chain-token";
import { useVaultScheduleById } from "@/hooks/use-vault-schedule-by-id";
import { useVaultClaim } from "@/hooks/use-vault-claim";
import { fromPlanck } from "@/lib/denominations";
import { toH160 } from "@/lib/vault";
import {
  vaultScheduleStatus,
  formatVaultDate,
  formatVaultDateStr,
  vaultTimeRemaining,
  vaultDailyRate,
} from "@/lib/vault-utils";

export default function VaultDetailPage() {
  const params = useParams();
  const [claimingId, setClaimingId] = useState<bigint | null>(null);

  let scheduleId: bigint | null = null;
  try {
    scheduleId = BigInt(params.id as string);
  } catch {
    // invalid id
  }

  const { account } = useAccount();
  const { chain } = useChain();
  const { client, loading: clientLoading } = useClient();
  const { symbol, denominations } = useChainToken(client);
  const chainId = chain?.genesisHash ?? "";
  const { schedule, loading, error, refetch } = useVaultScheduleById(
    client,
    scheduleId,
    chainId,
    account?.address
  );
  const { claim, isPending: claimPending } = useVaultClaim(client, chainId);

  if (!account) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <ConnectPrompt />
      </div>
    );
  }

  if (clientLoading || loading) {
    return (
      <div className="container py-8 md:py-12 mx-auto max-w-2xl">
        <VaultDetailSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-8 md:py-12 mx-auto max-w-2xl">
        <Link
          href="/app/vesting"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Schedules
        </Link>
        <Alert className="bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800">
          <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
          <AlertDescription className="text-sm text-red-700 dark:text-red-400">
            {error}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!schedule) {
    return (
      <div className="container py-8 md:py-12 mx-auto max-w-2xl">
        <Link
          href="/app/vesting"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Schedules
        </Link>
        <Card className="shadow-card dark:shadow-card-dark">
          <CardContent className="p-12 text-center">
            <p className="text-lg text-muted-foreground">
              Vault schedule not found.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const denom = denominations[0];
  const status = vaultScheduleStatus(
    schedule.startTime,
    schedule.cliffDuration,
    schedule.vestingDuration,
    schedule.revoked
  );

  const vestedStr = fromPlanck(schedule.vested.toString(), denom);
  const totalStr = fromPlanck(schedule.totalAmount.toString(), denom);
  const remainingAmount = schedule.totalAmount - schedule.vested;
  const remainingStr = fromPlanck(remainingAmount.toString(), denom);
  const claimableStr = fromPlanck(schedule.claimable.toString(), denom);
  const dailyRate = vaultDailyRate(schedule.totalAmount, schedule.vestingDuration);
  const dailyRateStr = fromPlanck(dailyRate.toString(), denom);

  const startDate = formatVaultDate(schedule.startTime);
  const endDate = formatVaultDate(schedule.endTime);
  const timeLeft = vaultTimeRemaining(schedule.endTime);

  // Determine if current user is the beneficiary
  let isBeneficiary = false;
  try {
    const userH160 = toH160(account.address).toLowerCase();
    isBeneficiary = userH160 === schedule.beneficiary.toLowerCase();
  } catch {
    // conversion failed
  }

  const handleClaim = async () => {
    setClaimingId(schedule.id);
    const success = await claim(schedule.id);
    if (success) refetch();
    setClaimingId(null);
  };

  const canClaim =
    isBeneficiary &&
    schedule.claimable > BigInt(0) &&
    (status === "vesting" || status === "complete");

  return (
    <div className="container py-8 md:py-12 mx-auto max-w-2xl">
      <Link
        href="/app/vesting"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Schedules
      </Link>

      {/* Header with label + badges */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <h1 className="text-2xl md:text-3xl font-bold">{schedule.label}</h1>
        <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border-0">
          Vault
        </Badge>
        {schedule.revocable && (
          <Badge variant="outline">
            <Shield className="h-3 w-3 mr-1" />
            Revocable
          </Badge>
        )}
        {status === "pre-start" && (
          <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-0">
            <Clock className="h-3 w-3 mr-1" />
            Starts {formatVaultDateStr(startDate)}
          </Badge>
        )}
        {status === "cliff-active" && (
          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-0">
            Cliff Active
          </Badge>
        )}
        {status === "complete" && (
          <Badge className="bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 border-0">
            Complete
          </Badge>
        )}
        {status === "revoked" && (
          <Badge className="bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-0">
            Revoked
          </Badge>
        )}
      </div>

      <Card className="shadow-card dark:shadow-card-dark">
        <CardContent className="p-6">
          {/* Circular Progress */}
          <div className="flex flex-col items-center mb-8">
            <CircularProgress
              percentage={schedule.progress}
              size={200}
              strokeWidth={14}
              progressColor="#7B3FE4"
            />
            <p className="mt-3 text-sm text-muted-foreground">
              {status === "revoked"
                ? "Schedule revoked"
                : status === "pre-start"
                  ? `Starts ${formatVaultDateStr(startDate)}`
                  : `${timeLeft} remaining`}
            </p>
          </div>

          {/* Amounts grid */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Vested</p>
              <p className="font-semibold">
                {vestedStr} {symbol}
              </p>
            </div>
            <div className="text-center p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Total</p>
              <p className="font-semibold">
                {totalStr} {symbol}
              </p>
            </div>
            <div className="text-center p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Remaining</p>
              <p className="font-semibold">
                {remainingStr} {symbol}
              </p>
            </div>
          </div>

          {/* Daily Rate */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Daily Rate</p>
              <p className="font-semibold">
                {dailyRateStr} {symbol}/day
              </p>
            </div>
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Claimable</p>
              <p className="font-semibold">
                {claimableStr} {symbol}
              </p>
            </div>
          </div>

          {/* Cliff info (only if cliff exists) */}
          {schedule.cliffDuration > BigInt(0) && (
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-3 bg-muted/30 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">
                  Cliff Duration
                </p>
                <p className="font-semibold text-sm">
                  {Math.floor(Number(schedule.cliffDuration) / 86400)} days
                </p>
              </div>
              <div className="p-3 bg-muted/30 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">
                  Cliff Ends
                </p>
                <p className="font-semibold text-sm">
                  {formatVaultDateStr(formatVaultDate(schedule.cliffEndTime))}
                </p>
              </div>
            </div>
          )}

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Start Date</p>
              <p className="font-semibold text-sm">
                {formatVaultDateStr(startDate)}
              </p>
            </div>
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">End Date</p>
              <p className="font-semibold text-sm">
                {formatVaultDateStr(endDate)}
              </p>
            </div>
          </div>

          {/* Status info */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Revocable</p>
              <p className="font-semibold text-sm">
                {schedule.revocable ? "Yes" : "No"}
              </p>
            </div>
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Status</p>
              <p className="font-semibold text-sm capitalize">{status.replace("-", " ")}</p>
            </div>
          </div>

          {/* Claim section */}
          {isBeneficiary ? (
            <div className="pt-4 border-t">
              {status === "pre-start" && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  This schedule starts on {formatVaultDateStr(startDate)}. No tokens are claimable yet.
                </p>
              )}
              {status === "cliff-active" && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Cliff active until{" "}
                  {formatVaultDateStr(formatVaultDate(schedule.cliffEndTime))}.
                  No tokens are claimable during the cliff period.
                </p>
              )}
              {status === "revoked" && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  This schedule has been revoked. No further tokens can be claimed.
                </p>
              )}
              {canClaim && (
                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleClaim}
                  disabled={claimPending || claimingId !== null}
                >
                  {claimPending
                    ? "Claiming..."
                    : `Claim ${claimableStr} ${symbol}`}
                </Button>
              )}
              {(status === "vesting" || status === "complete") &&
                schedule.claimable === BigInt(0) && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    All vested tokens have been claimed.
                  </p>
                )}
            </div>
          ) : (
            <div className="pt-4 border-t">
              <Alert className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
                <AlertCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertDescription className="text-sm text-blue-700 dark:text-blue-400">
                  You are viewing this schedule as an admin. Only the
                  beneficiary can claim tokens.
                </AlertDescription>
              </Alert>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
