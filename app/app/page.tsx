"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Info,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Zap,
  Layers,
  Plus,
  Merge,
  Users,
} from "lucide-react";
import { useAccount, useChain } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { VestingHistorySheet } from "@/components/app/history-sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CircularProgress } from "@/components/app/circular-progress";
import { ConnectPrompt } from "@/components/app/connect-prompt";
import { DashboardSkeleton } from "@/components/app/vesting-skeleton";

import { useClient } from "@/context/client";
import { useChainToken } from "@/hooks/use-chain-token";
import { useVesting } from "@/hooks/use-vesting";
import { useClaimVesting } from "@/hooks/use-claim-vesting";
import { useTokenPrice } from "@/hooks/use-token-price";
import { useVestingHistory } from "@/hooks/use-vesting-history";
import { useVaultSchedules } from "@/hooks/use-vault-schedules";
import { useVaultClaim } from "@/hooks/use-vault-claim";
import { fromPlanck } from "@/lib/denominations";
import { getChainInfo, getHistoryNetworks } from "@/lib/chain-utils";
import { getScheduleLabel } from "@/lib/schedule-labels";
import { hasVaultOnChain } from "@/lib/vault";
import {
  perBlockToPerDay,
  blocksToTimeRemaining,
  getScheduleColor,
  BLOCK_TIME_MS,
} from "@/lib/vesting-rates";
import {
  vaultScheduleStatus,
  formatVaultDate,
  formatVaultDateStr,
  vaultDailyRate,
} from "@/lib/vault-utils";

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AppPage() {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [claimingVaultId, setClaimingVaultId] = useState<bigint | null>(null);

  const { account } = useAccount();
  const { chain } = useChain();
  const { client, loading: clientLoading } = useClient();
  const { symbol, denominations } = useChainToken(client);
  const vestingData = useVesting(client, account?.address);
  const { claim, isPending: claiming } = useClaimVesting(client);
  const chainId = chain?.genesisHash ?? "";
  const chainInfo = getChainInfo(chainId);
  const chainName = chainInfo.displayName;
  const { price } = useTokenPrice(chainId);
  const historyNetworks = getHistoryNetworks(chainId);
  const {
    history,
    loading: historyLoading,
    error: historyError,
  } = useVestingHistory(account?.address, historyNetworks);
  const vaultEnabled = hasVaultOnChain(chainId);
  const vaultData = useVaultSchedules(client, account?.address, chainId);
  const { claim: vaultClaim, isPending: vaultClaimPending } = useVaultClaim(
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

  // --- State booleans ---
  const nativeOk = !vestingData.loading && !vestingData.error;
  const vaultOk = !vaultData.loading && !vaultData.error;
  const nativeRenderable = nativeOk;
  const vaultRenderable = vaultEnabled && vaultOk;

  const activeVaultSchedules = vaultRenderable
    ? vaultData.schedules.filter(
        (s) => !s.revoked && s.released < s.totalAmount
      )
    : [];
  const settledVaultSchedules = vaultRenderable
    ? vaultData.schedules.filter(
        (s) => s.revoked || s.released >= s.totalAmount
      )
    : [];

  const hasNativeActive =
    nativeRenderable && vestingData.schedules.length > 0;
  const hasVaultActive = vaultRenderable && activeVaultSchedules.length > 0;
  const hasNativeHistory = nativeRenderable && history.length > 0;
  const hasVaultAny = vaultRenderable && vaultData.schedules.length > 0;
  const hasAnyActive = hasNativeActive || hasVaultActive;

  // --- Loading ---
  const baseLoading =
    clientLoading || vestingData.loading || (vaultEnabled && vaultData.loading);
  const dashboardLoading = baseLoading || (!hasAnyActive && historyLoading);

  if (dashboardLoading) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          My Vesting Dashboard
        </h1>
        <DashboardSkeleton />
      </div>
    );
  }

  // --- Error handling ---
  // Full error: all sources failed
  if (vestingData.error && (!vaultEnabled || vaultData.error)) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          My Vesting Dashboard
        </h1>
        <Alert className="bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800">
          <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
          <AlertDescription className="text-sm text-red-700 dark:text-red-400">
            {vestingData.error}
          </AlertDescription>
        </Alert>
        <Button className="mt-4" onClick={vestingData.refetch}>
          Retry
        </Button>
      </div>
    );
  }

  const showNativeError = vestingData.error && vaultRenderable;
  const showVaultError = vaultEnabled && vaultData.error && nativeRenderable;

  const denom = denominations?.[0];

  // =============================================
  // Branch 1: hasAnyActive — full dashboard
  // =============================================
  if (hasAnyActive) {
    // Native aggregates
    const nativeVestedTotal = hasNativeActive
      ? vestingData.totalUnlocked
      : BigInt(0);
    const nativeLockedTotal = hasNativeActive ? vestingData.totalLocked : BigInt(0);
    const nativeClaimable = hasNativeActive ? vestingData.claimable : BigInt(0);
    const nativeScheduleCount = hasNativeActive
      ? vestingData.schedules.length
      : 0;

    const totalPerBlock = hasNativeActive
      ? vestingData.schedules.reduce((sum, s) => sum + s.perBlock, BigInt(0))
      : BigInt(0);

    // Vault aggregates
    const vaultVestedTotal = hasVaultActive
      ? activeVaultSchedules.reduce((sum, s) => sum + s.vested, BigInt(0))
      : BigInt(0);
    const vaultLockedTotal = hasVaultActive
      ? activeVaultSchedules.reduce((sum, s) => sum + s.totalAmount, BigInt(0))
      : BigInt(0);
    const vaultClaimableSchedules = hasVaultActive
      ? activeVaultSchedules.filter((s) => s.claimable > BigInt(0))
      : [];

    // Combined progress
    const combinedTotal = nativeLockedTotal + vaultLockedTotal;
    const combinedVested = nativeVestedTotal + vaultVestedTotal;
    const progress =
      combinedTotal > BigInt(0)
        ? Math.round(
            Number((combinedVested * BigInt(10000)) / combinedTotal) / 100
          )
        : 0;
    const totalHuman = denom
      ? fromPlanck(combinedTotal.toString(), denom)
      : "0";

    // Native rates
    const perBlockHuman = denom
      ? fromPlanck(totalPerBlock.toString(), denom)
      : "0";
    const perDayHuman = denom
      ? fromPlanck(perBlockToPerDay(totalPerBlock).toString(), denom)
      : "0";

    // Native claimable
    const claimableHuman = denom
      ? fromPlanck(nativeClaimable.toString(), denom)
      : "0";
    const vestedHuman = denom
      ? fromPlanck(nativeVestedTotal.toString(), denom)
      : "0";
    const claimableUSD =
      price && nativeClaimable > BigInt(0)
        ? (parseFloat(claimableHuman) * price).toFixed(2)
        : null;

    // Dates (native block-based)
    let startDate = new Date();
    let endDate = new Date();
    let blocksUntilEarliest = 0;

    if (hasNativeActive) {
      const earliestStart = vestingData.schedules.reduce(
        (min, s) => (s.startingBlock < min ? s.startingBlock : min),
        vestingData.schedules[0].startingBlock
      );
      const latestEnd = vestingData.schedules.reduce(
        (max, s) => (s.endBlock > max ? s.endBlock : max),
        vestingData.schedules[0].endBlock
      );
      startDate = new Date(
        Date.now() -
          (vestingData.currentBlock - earliestStart) * BLOCK_TIME_MS
      );
      endDate = new Date(
        Date.now() +
          (latestEnd - vestingData.currentBlock) * BLOCK_TIME_MS
      );

      const earliestCompleting = vestingData.schedules
        .filter((s) => s.endBlock > vestingData.currentBlock)
        .sort((a, b) => a.endBlock - b.endBlock)[0];
      blocksUntilEarliest = earliestCompleting
        ? Math.max(
            0,
            earliestCompleting.endBlock - vestingData.currentBlock
          )
        : 0;
    }

    // For vault: extend date range
    if (hasVaultActive) {
      const vaultEarliestStart = activeVaultSchedules.reduce(
        (min, s) => (s.startTime < min ? s.startTime : min),
        activeVaultSchedules[0].startTime
      );
      const vaultLatestEnd = activeVaultSchedules.reduce(
        (max, s) => (s.endTime > max ? s.endTime : max),
        activeVaultSchedules[0].endTime
      );
      const vaultStart = formatVaultDate(vaultEarliestStart);
      const vaultEnd = formatVaultDate(vaultLatestEnd);

      if (!hasNativeActive || vaultStart < startDate) startDate = vaultStart;
      if (!hasNativeActive || vaultEnd > endDate) endDate = vaultEnd;
    }

    // Progress subtitle
    const progressSubtitle = (() => {
      const parts: string[] = [];
      if (hasNativeActive)
        parts.push(`${nativeScheduleCount} native`);
      if (hasVaultActive)
        parts.push(`${activeVaultSchedules.length} vault`);
      return parts.join(" + ") + " schedule" + (nativeScheduleCount + activeVaultSchedules.length !== 1 ? "s" : "");
    })();

    const handleNativeClaim = async () => {
      await claim();
      vestingData.refetch();
    };

    const handleVaultClaim = async (scheduleId: bigint) => {
      setClaimingVaultId(scheduleId);
      const success = await vaultClaim(scheduleId);
      if (success) vaultData.refetch();
      setClaimingVaultId(null);
    };

    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          My Vesting Dashboard
        </h1>

        {/* Partial error alerts */}
        {showNativeError && (
          <Alert className="mb-6 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-sm text-amber-700 dark:text-amber-400">
              Could not load native vesting schedules.
            </AlertDescription>
          </Alert>
        )}
        {showVaultError && (
          <Alert className="mb-6 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-sm text-amber-700 dark:text-amber-400">
              Could not load vault schedules.
            </AlertDescription>
          </Alert>
        )}

        {/* Row 1: Claimable Now + Vesting Progress */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Claimable Now Card */}
          <Card className="shadow-card dark:shadow-card-dark">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-green-500"></span>
                <CardTitle className="text-lg font-medium">
                  Claimable Now
                </CardTitle>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                      >
                        <Info className="h-4 w-4" />
                        <span className="sr-only">Info</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>
                        Tokens you can claim right now from vesting schedules
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Button
                variant="ghost"
                className="text-primary flex items-center gap-1 text-sm"
                onClick={() => setHistoryOpen(true)}
              >
                History
                <ChevronRight className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {/* Native claimable section */}
              {hasNativeActive && (
                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-4">
                    <h2 className="text-4xl font-bold">
                      {claimableUSD
                        ? `$${claimableUSD}`
                        : `${claimableHuman} ${symbol}`}
                    </h2>
                    <TrendingUp className="h-5 w-5 text-green-500" />
                  </div>

                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-md bg-primary/10 flex items-center justify-center">
                        <div className="w-3 h-3 rounded-sm bg-primary"></div>
                      </div>
                      <span className="text-sm">
                        {claimableHuman} {symbol}
                      </span>
                    </div>
                    {price != null ? (
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {symbol} Price: ${price.toFixed(2)}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <p className="text-xs text-muted-foreground mb-4">
                    Vesting {perBlockHuman} {symbol}/block
                    {nativeScheduleCount > 1 &&
                      ` · ${nativeScheduleCount} schedules`}
                    {" "}· Total vested: {vestedHuman} {symbol}
                  </p>

                  <Alert className="mb-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
                    <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <AlertDescription className="text-sm text-amber-700 dark:text-amber-400">
                      Values are approximate calculations based on your
                      vested amount per block.
                    </AlertDescription>
                  </Alert>

                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleNativeClaim}
                    disabled={claiming || nativeClaimable === BigInt(0)}
                  >
                    {claiming
                      ? "Claiming..."
                      : nativeClaimable > BigInt(0)
                        ? `Claim ${claimableHuman} ${symbol}`
                        : "Nothing to claim"}
                  </Button>
                </div>
              )}

              {/* Divider */}
              {hasNativeActive && vaultClaimableSchedules.length > 0 && (
                <div className="border-t my-4" />
              )}

              {/* Vault claimable section */}
              {vaultClaimableSchedules.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-3">
                    Vault Schedules
                  </p>
                  <div className="space-y-2">
                    {vaultClaimableSchedules.map((vs) => {
                      const vsClaimableStr = denom
                        ? fromPlanck(vs.claimable.toString(), denom)
                        : "0";
                      return (
                        <div
                          key={vs.id.toString()}
                          className="flex items-center justify-between gap-3 p-3 bg-muted/30 rounded-lg"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium truncate">
                                {vs.label}
                              </p>
                              <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border-0 text-xs">
                                Vault
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {vsClaimableStr} {symbol} claimable
                            </p>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => handleVaultClaim(vs.id)}
                            disabled={
                              vaultClaimPending ||
                              claimingVaultId !== null
                            }
                          >
                            {claimingVaultId === vs.id
                              ? "Claiming..."
                              : "Claim"}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* If only vault active, no native — show price if no native section */}
              {!hasNativeActive && vaultClaimableSchedules.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No tokens claimable right now.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Vesting Progress Card */}
          <Card className="shadow-card dark:shadow-card-dark">
            <CardHeader>
              <CardTitle>Vesting Progress</CardTitle>
              <p className="text-sm text-muted-foreground">
                {progressSubtitle}
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center mb-6">
                <CircularProgress
                  percentage={progress}
                  size={180}
                  strokeWidth={12}
                />
                <div className="mt-4 text-center">
                  <h3 className="text-2xl font-bold">
                    {totalHuman} {symbol}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Total Vesting Amount
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground">Start Date</p>
                  <p className="font-medium">{formatDate(startDate)}</p>
                </div>
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground">End Date</p>
                  <p className="font-medium">{formatDate(endDate)}</p>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex justify-between mb-1">
                  <span className="text-sm font-medium">
                    Overall Progress
                  </span>
                  <span className="text-sm font-medium">{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Row 2: Vesting Stream Card — NATIVE ONLY */}
        {hasNativeActive && (
          <Card className="shadow-card dark:shadow-card-dark mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                Vesting Stream
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">
                    Daily Vesting Rate
                  </p>
                  <p className="text-xl font-bold">
                    {perDayHuman} {symbol}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {perBlockHuman} {symbol}/block
                  </p>
                </div>
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">
                    Time Remaining
                  </p>
                  <p className="text-xl font-bold">
                    {blocksToTimeRemaining(blocksUntilEarliest)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Until earliest schedule completes
                  </p>
                </div>
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">
                    Active Schedules
                  </p>
                  <p className="text-xl font-bold">{nativeScheduleCount}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Tokens unlock continuously every ~6s
                    {hasVaultActive && (
                      <>
                        <br />+ {activeVaultSchedules.length} vault
                      </>
                    )}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Row 3: Schedules Summary — active only */}
        <Card className="shadow-card dark:shadow-card-dark mb-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Schedules</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="text-primary"
            >
              <Link href="/app/vesting">
                View All
                <ChevronRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {/* Native schedule rows */}
              {hasNativeActive &&
                vestingData.schedules.map((schedule) => {
                  const label = getScheduleLabel(
                    chainId,
                    account.address,
                    schedule.index
                  );
                  const color = getScheduleColor(schedule.index);
                  const perDayStr = denom
                    ? fromPlanck(
                        perBlockToPerDay(schedule.perBlock).toString(),
                        denom
                      )
                    : "0";

                  return (
                    <Link
                      key={`native-${schedule.index}`}
                      href={`/app/vesting/${schedule.index}`}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                      <div
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{label}</p>
                      </div>
                      <div className="w-24 shrink-0">
                        <Progress
                          value={Math.round(schedule.progress)}
                          className="h-1.5"
                        />
                      </div>
                      <span className="text-sm text-muted-foreground tabular-nums shrink-0 w-28 text-right">
                        {perDayStr} {symbol}/day
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </Link>
                  );
                })}

              {/* Vault active schedule rows */}
              {hasVaultActive &&
                activeVaultSchedules.map((vs) => {
                  const status = vaultScheduleStatus(
                    vs.startTime,
                    vs.cliffDuration,
                    vs.vestingDuration,
                    vs.revoked
                  );
                  const dailyRate = vaultDailyRate(
                    vs.totalAmount,
                    vs.vestingDuration
                  );
                  const dailyRateStr = denom
                    ? fromPlanck(dailyRate.toString(), denom)
                    : "0";

                  return (
                    <Link
                      key={`vault-${vs.id}`}
                      href={`/app/vesting/vault/${vs.id}`}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                      <div className="w-3 h-3 rounded-full shrink-0 bg-purple-500" />
                      <div className="flex-1 min-w-0 flex items-center gap-2">
                        <p className="text-sm font-medium">{vs.label}</p>
                        <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border-0 text-xs">
                          Vault
                        </Badge>
                        {status === "pre-start" && (
                          <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-0 text-xs">
                            Starts{" "}
                            {formatVaultDateStr(
                              formatVaultDate(vs.startTime)
                            )}
                          </Badge>
                        )}
                        {status === "cliff-active" && (
                          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-0 text-xs">
                            Cliff Active
                          </Badge>
                        )}
                        {status === "complete" && (
                          <Badge className="bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 border-0 text-xs">
                            Complete
                          </Badge>
                        )}
                      </div>
                      <div className="w-24 shrink-0">
                        <Progress
                          value={Math.round(vs.progress)}
                          className="h-1.5"
                        />
                      </div>
                      <span className="text-sm text-muted-foreground tabular-nums shrink-0 w-28 text-right">
                        {dailyRateStr} {symbol}/day
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </Link>
                  );
                })}
            </div>
          </CardContent>
        </Card>

        {/* Row 4: Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Button
            variant="outline"
            className="h-auto py-4 justify-start"
            asChild
          >
            <Link href="/app/vesting">
              <Layers className="h-5 w-5 mr-3 text-primary" />
              <div className="text-left">
                <p className="font-medium">View All Schedules</p>
                <p className="text-xs text-muted-foreground">
                  Detailed schedule list
                </p>
              </div>
            </Link>
          </Button>
          <Button
            variant="outline"
            className="h-auto py-4 justify-start"
            asChild
          >
            <Link href="/app/vesting/create">
              <Plus className="h-5 w-5 mr-3 text-primary" />
              <div className="text-left">
                <p className="font-medium">Create Vested Transfer</p>
                <p className="text-xs text-muted-foreground">
                  Send tokens with vesting
                </p>
              </div>
            </Link>
          </Button>
          {nativeScheduleCount >= 2 && (
            <Button
              variant="outline"
              className="h-auto py-4 justify-start"
              asChild
            >
              <Link href="/app/vesting/merge">
                <Merge className="h-5 w-5 mr-3 text-primary" />
                <div className="text-left">
                  <p className="font-medium">Merge Schedules</p>
                  <p className="text-xs text-muted-foreground">
                    Combine two schedules
                  </p>
                </div>
              </Link>
            </Button>
          )}
          {vaultEnabled && (
            <Button
              variant="outline"
              className="h-auto py-4 justify-start"
              asChild
            >
              <Link href="/app/vesting/created">
                <Users className="h-5 w-5 mr-3 text-primary" />
                <div className="text-left">
                  <p className="font-medium">Schedules You Created</p>
                  <p className="text-xs text-muted-foreground">
                    Manage vault schedules
                  </p>
                </div>
              </Link>
            </Button>
          )}
        </div>

        <VestingHistorySheet
          open={historyOpen}
          onOpenChange={setHistoryOpen}
          history={history}
          loading={historyLoading}
          error={historyError}
          symbol={symbol}
          denomination={denominations?.[0]}
          price={price}
          scheduleCount={nativeScheduleCount}
        />
      </div>
    );
  }

  // =============================================
  // Branch 2: no active + has native history
  // =============================================
  if (hasNativeHistory) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          My Vesting Dashboard
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card className="shadow-card dark:shadow-card-dark">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <CardTitle className="text-lg font-medium">
                  Vesting Complete
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center py-6">
                <CircularProgress
                  percentage={100}
                  size={160}
                  strokeWidth={12}
                />
                <p className="mt-4 text-lg font-medium text-green-600 dark:text-green-400">
                  All vesting schedules fully claimed
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {history.length} claim{history.length !== 1 ? "s" : ""}{" "}
                  made on {chainName}
                </p>
              </div>

              <Progress value={100} className="h-2 mb-2" />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>100% Vested</span>
                <span>Complete</span>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card dark:shadow-card-dark">
            <CardHeader>
              <CardTitle className="text-lg font-medium">
                Claim History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 max-h-[400px] overflow-y-auto">
                {history.map((item, index) => {
                  const histDenom = denominations?.[0];
                  const amountHuman =
                    item.unlockedPlanck && histDenom
                      ? fromPlanck(item.unlockedPlanck, histDenom)
                      : null;
                  return (
                    <a
                      key={index}
                      href={`${item.subscanUrl}/extrinsic/${item.extrinsicHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          item.success ? "bg-green-500" : "bg-red-500"
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">
                          {item.date.toLocaleDateString("en-US", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Vesting Claimed
                        </p>
                      </div>
                      {amountHuman && (
                        <span className="text-sm font-semibold tabular-nums shrink-0">
                          +
                          {parseFloat(amountHuman).toLocaleString(undefined, {
                            maximumFractionDigits: 2,
                          })}{" "}
                          {symbol}
                        </span>
                      )}
                    </a>
                  );
                })}
              </div>

              <div className="flex justify-between pt-4 mt-4 border-t text-sm">
                <span className="font-medium">Total Claims</span>
                <span className="font-medium">{history.length}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Settled vault schedules below native history (if any) */}
        {hasVaultAny && settledVaultSchedules.length > 0 && (
          <Card className="shadow-card dark:shadow-card-dark mb-8">
            <CardHeader>
              <CardTitle className="text-lg font-medium">
                Vault Schedules
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {settledVaultSchedules.map((vs) => {
                  const status = vaultScheduleStatus(
                    vs.startTime,
                    vs.cliffDuration,
                    vs.vestingDuration,
                    vs.revoked
                  );
                  const totalStr = denom
                    ? fromPlanck(vs.totalAmount.toString(), denom)
                    : "—";

                  return (
                    <Link
                      key={vs.id.toString()}
                      href={`/app/vesting/vault/${vs.id}`}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="w-3 h-3 rounded-full shrink-0 bg-purple-500" />
                      <div className="flex-1 min-w-0 flex items-center gap-2">
                        <p className="text-sm font-medium">{vs.label}</p>
                        <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border-0 text-xs">
                          Vault
                        </Badge>
                        {status === "complete" && (
                          <Badge className="bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 border-0 text-xs">
                            Complete
                          </Badge>
                        )}
                        {status === "revoked" && (
                          <Badge className="bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-0 text-xs">
                            Revoked
                          </Badge>
                        )}
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {totalStr} {symbol}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  // =============================================
  // Branch 3: no active + no native history + has settled vault
  // =============================================
  if (hasVaultAny) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          My Vesting Dashboard
        </h1>

        <Card className="shadow-card dark:shadow-card-dark mb-6">
          <CardContent className="p-8 text-center">
            <h2 className="text-xl font-semibold mb-2">No Active Schedules</h2>
            <p className="text-muted-foreground mb-6">
              All vault schedules on this chain are complete or revoked.
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-card dark:shadow-card-dark mb-6">
          <CardHeader>
            <CardTitle className="text-lg font-medium">
              Vault Schedules
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {vaultData.schedules.map((vs) => {
                const status = vaultScheduleStatus(
                  vs.startTime,
                  vs.cliffDuration,
                  vs.vestingDuration,
                  vs.revoked
                );
                const totalStr = denom
                  ? fromPlanck(vs.totalAmount.toString(), denom)
                  : "—";

                return (
                  <Link
                    key={vs.id.toString()}
                    href={`/app/vesting/vault/${vs.id}`}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="w-3 h-3 rounded-full shrink-0 bg-purple-500" />
                    <div className="flex-1 min-w-0 flex items-center gap-2">
                      <p className="text-sm font-medium">{vs.label}</p>
                      <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border-0 text-xs">
                        Vault
                      </Badge>
                      {status === "complete" && (
                        <Badge className="bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 border-0 text-xs">
                          Complete
                        </Badge>
                      )}
                      {status === "revoked" && (
                        <Badge className="bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-0 text-xs">
                          Revoked
                        </Badge>
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {totalStr} {symbol}
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="text-center">
          <Button variant="outline" asChild>
            <Link href="/app/vesting">
              View all schedules
              <ChevronRight className="h-4 w-4 ml-1" />
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // =============================================
  // Branch 4: true empty (or history failed)
  // =============================================
  return (
    <div className="container py-8 md:py-12 mx-auto">
      <h1 className="text-3xl md:text-4xl font-bold mb-8">
        My Vesting Dashboard
      </h1>
      {historyError && (
        <Alert className="mb-6 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
          <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertDescription className="text-sm text-amber-700 dark:text-amber-400">
            Could not load claim history. If you have completed vesting
            schedules, they may not be shown.
          </AlertDescription>
        </Alert>
      )}
      <Card className="shadow-card dark:shadow-card-dark">
        <CardContent className="p-12 text-center">
          <p className="text-lg text-muted-foreground">
            No vesting schedules found for this account on {chainName}.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
