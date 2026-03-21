"use client";

import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Plus,
  Merge,
  Shield,
  Users,
} from "lucide-react";
import { useAccount, useChain } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ConnectPrompt } from "@/components/app/connect-prompt";
import { VestingPageSkeleton } from "@/components/app/vesting-skeleton";

import { useClient } from "@/context/client";
import { useChainToken } from "@/hooks/use-chain-token";
import { useVesting } from "@/hooks/use-vesting";
import { useVestingConstants } from "@/hooks/use-vesting-constants";
import { useVestingHistory } from "@/hooks/use-vesting-history";
import { useVaultSchedules } from "@/hooks/use-vault-schedules";
import { fromPlanck } from "@/lib/denominations";
import { getChainInfo, getHistoryNetworks } from "@/lib/chain-utils";
import { getScheduleLabel } from "@/lib/schedule-labels";
import { hasVaultOnChain } from "@/lib/vault";
import {
  perBlockToPerDay,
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

export default function VestingPage() {
  const { account } = useAccount();
  const { chain } = useChain();
  const { client, loading: clientLoading } = useClient();
  const { symbol, denominations } = useChainToken(client);
  const vestingData = useVesting(client, account?.address);
  const { maxVestingSchedules } = useVestingConstants(client);
  const chainId = chain?.genesisHash ?? "";
  const chainInfo = getChainInfo(chainId);
  const chainName = chainInfo.displayName;
  const vaultEnabled = hasVaultOnChain(chainId);

  const vaultData = useVaultSchedules(client, account?.address, chainId);

  const historyNetworks = getHistoryNetworks(chainId);
  const {
    history,
    loading: historyLoading,
    error: historyError,
  } = useVestingHistory(account?.address, historyNetworks);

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

  const hasNativeAny = nativeRenderable && vestingData.schedules.length > 0;
  const hasVaultAny = vaultRenderable && vaultData.schedules.length > 0;
  const hasNativeHistory = nativeRenderable && history.length > 0;
  const hasAnySchedules = hasNativeAny || hasVaultAny;

  // --- Loading ---
  const baseLoading =
    clientLoading || vestingData.loading || (vaultEnabled && vaultData.loading);
  const vestingListLoading =
    baseLoading || (!hasAnySchedules && historyLoading);

  if (vestingListLoading) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          Vesting Schedules
        </h1>
        <VestingPageSkeleton />
      </div>
    );
  }

  // --- Error handling ---
  // Full error: both sources failed (or only source failed)
  if (vestingData.error && (!vaultEnabled || vaultData.error)) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          Vesting Schedules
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

  // --- Partial error alerts ---
  const showNativeError = vestingData.error && vaultRenderable;
  const showVaultError = vaultEnabled && vaultData.error && nativeRenderable;

  // --- Vault schedule categorization ---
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

  const denom = denominations?.[0];

  // Branch 1: has schedules
  if (hasAnySchedules) {
    const nativeCount = hasNativeAny ? vestingData.schedules.length : 0;
    const vaultCount = hasVaultAny ? vaultData.schedules.length : 0;

    const slotLabel =
      nativeCount > 0 && vaultCount > 0
        ? `${nativeCount} native + ${vaultCount} vault`
        : nativeCount > 0
          ? `${nativeCount} of ${maxVestingSchedules} slots`
          : `${vaultCount} vault`;

    return (
      <div className="container py-8 md:py-12 mx-auto">
        {/* Header row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl md:text-4xl font-bold">
              Vesting Schedules
            </h1>
            <span className="text-sm text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-full">
              {slotLabel}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/app/vesting/create">
                <Plus className="h-4 w-4 mr-1" />
                Create Transfer
              </Link>
            </Button>
            {nativeCount >= 2 && (
              <Button variant="outline" size="sm" asChild>
                <Link href="/app/vesting/merge">
                  <Merge className="h-4 w-4 mr-1" />
                  Merge
                </Link>
              </Button>
            )}
            {vaultEnabled && (
              <Button variant="outline" size="sm" asChild>
                <Link href="/app/vesting/created">
                  <Users className="h-4 w-4 mr-1" />
                  Created
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Partial error alerts */}
        {showNativeError && (
          <Alert className="mb-6 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-sm text-amber-700 dark:text-amber-400">
              Could not load native vesting schedules. Showing vault schedules only.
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

        {/* Active schedules */}
        <div className="grid grid-cols-1 gap-4">
          {/* Native schedule cards */}
          {hasNativeAny &&
            vestingData.schedules.map((schedule) => {
              const label = getScheduleLabel(
                chainId,
                account.address,
                schedule.index
              );
              const color = getScheduleColor(schedule.index);
              const vestedStr = denom
                ? fromPlanck(schedule.unlocked.toString(), denom)
                : "—";
              const totalStr = denom
                ? fromPlanck(schedule.locked.toString(), denom)
                : "—";
              const perDayStr = denom
                ? fromPlanck(
                    perBlockToPerDay(schedule.perBlock).toString(),
                    denom
                  )
                : "—";

              const startDate = new Date(
                Date.now() -
                  (vestingData.currentBlock - schedule.startingBlock) *
                    BLOCK_TIME_MS
              );

              return (
                <Link
                  key={`native-${schedule.index}`}
                  href={`/app/vesting/${schedule.index}`}
                  className="block"
                >
                  <Card className="shadow-card dark:shadow-card-dark hover:bg-muted/30 transition-colors cursor-pointer">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <div>
                            <h3 className="font-medium">{label}</h3>
                            <p className="text-sm text-muted-foreground">
                              {perDayStr} {symbol}/day
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="font-medium">
                              {vestedStr}/{totalStr} {symbol}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {Math.round(schedule.progress)}% Vested
                            </p>
                          </div>
                          <ChevronRight className="h-5 w-5 text-muted-foreground" />
                        </div>
                      </div>

                      <Progress
                        value={Math.round(schedule.progress)}
                        className="h-2 mb-2"
                      />

                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{formatDate(startDate)}</span>
                        <span>{formatDate(schedule.estimatedEndDate)}</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}

          {/* Active vault schedule cards */}
          {activeVaultSchedules.map((vs) => {
            const status = vaultScheduleStatus(
              vs.startTime,
              vs.cliffDuration,
              vs.vestingDuration,
              vs.revoked
            );
            const totalStr = denom
              ? fromPlanck(vs.totalAmount.toString(), denom)
              : "—";
            const vestedStr = denom
              ? fromPlanck(vs.vested.toString(), denom)
              : "—";
            const dailyRate = vaultDailyRate(
              vs.totalAmount,
              vs.vestingDuration
            );
            const dailyRateStr = denom
              ? fromPlanck(dailyRate.toString(), denom)
              : "—";
            const startDate = formatVaultDate(vs.startTime);
            const endDate = formatVaultDate(vs.endTime);

            return (
              <Link
                key={`vault-${vs.id}`}
                href={`/app/vesting/vault/${vs.id}`}
                className="block"
              >
                <Card className="shadow-card dark:shadow-card-dark hover:bg-muted/30 transition-colors cursor-pointer">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-3 h-3 rounded-full shrink-0 bg-purple-500" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-medium">{vs.label}</h3>
                            <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border-0 text-xs">
                              Vault
                            </Badge>
                            {vs.revocable && (
                              <Badge variant="outline" className="text-xs">
                                <Shield className="h-3 w-3 mr-0.5" />
                                Revocable
                              </Badge>
                            )}
                            {status === "pre-start" && (
                              <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-0 text-xs">
                                Starts {formatVaultDateStr(startDate)}
                              </Badge>
                            )}
                            {status === "cliff-active" && (
                              <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-0 text-xs">
                                Cliff Active
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {dailyRateStr} {symbol}/day
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-medium">
                            {vestedStr}/{totalStr} {symbol}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {Math.round(vs.progress)}% Vested
                          </p>
                        </div>
                        <ChevronRight className="h-5 w-5 text-muted-foreground" />
                      </div>
                    </div>

                    <Progress
                      value={Math.round(vs.progress)}
                      className="h-2 mb-2"
                    />

                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{formatVaultDateStr(startDate)}</span>
                      <span>{formatVaultDateStr(endDate)}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        {/* Settled/Revoked vault schedules section */}
        {settledVaultSchedules.length > 0 && (
          <>
            <h2 className="text-lg font-semibold text-muted-foreground mt-8 mb-4">
              Completed / Revoked
            </h2>
            <div className="grid grid-cols-1 gap-4">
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
                    key={`vault-settled-${vs.id}`}
                    href={`/app/vesting/vault/${vs.id}`}
                    className="block"
                  >
                    <Card className="shadow-card dark:shadow-card-dark opacity-60 hover:opacity-80 transition-all cursor-pointer">
                      <CardContent className="p-5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="w-3 h-3 rounded-full shrink-0 bg-purple-500" />
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-medium">{vs.label}</h3>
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
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <p className="font-medium">
                              {totalStr} {symbol}
                            </p>
                            <ChevronRight className="h-5 w-5 text-muted-foreground" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  }

  // Branch 2: no schedules but has native history
  if (hasNativeHistory) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          Vesting Schedules
        </h1>
        <Card className="shadow-card dark:shadow-card-dark">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              All Vesting Complete
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-6">
              All vesting schedules for this account on {chainName} have been
              fully claimed. Below is your claim history.
            </p>

            <div className="space-y-3">
              {history.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 py-2 border-b last:border-b-0"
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
                      Vesting Claimed &bull; Block #{item.blockNumber}
                    </p>
                  </div>
                  <a
                    href={`${item.subscanUrl}/extrinsic/${item.extrinsicHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:text-primary/80 transition-colors shrink-0"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              ))}
            </div>

            <div className="flex justify-between pt-4 mt-4 border-t text-sm">
              <span className="font-medium">Total Claims</span>
              <span className="font-medium">{history.length}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Branch 3: true empty (or history failed)
  return (
    <div className="container py-8 md:py-12 mx-auto">
      <h1 className="text-3xl md:text-4xl font-bold mb-8">
        Vesting Schedules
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
