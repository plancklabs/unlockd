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
} from "lucide-react";
import { useAccount, useChain } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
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
import { fromPlanck } from "@/lib/denominations";
import { getChainInfo, getHistoryNetworks } from "@/lib/chain-utils";
import { getScheduleLabel } from "@/lib/schedule-labels";
import {
  perBlockToPerDay,
  blocksToTimeRemaining,
  getScheduleColor,
  BLOCK_TIME_MS,
} from "@/lib/vesting-rates";

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AppPage() {
  const [historyOpen, setHistoryOpen] = useState(false);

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
  const { history, loading: historyLoading } = useVestingHistory(
    account?.address,
    historyNetworks
  );

  if (!account) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <ConnectPrompt />
      </div>
    );
  }

  if (clientLoading || vestingData.loading) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          My Vesting Dashboard
        </h1>
        <DashboardSkeleton />
      </div>
    );
  }

  if (vestingData.error) {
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

  if (vestingData.schedules.length === 0) {
    if (historyLoading) {
      return (
        <div className="container py-8 md:py-12 mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-8">
            My Vesting Dashboard
          </h1>
          <DashboardSkeleton />
        </div>
      );
    }

    if (history.length > 0) {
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
                    {history.length} claim{history.length !== 1 ? "s" : ""} made on {chainName}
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
                    const denom = denominations?.[0];
                    const amountHuman =
                      item.unlockedPlanck && denom
                        ? fromPlanck(item.unlockedPlanck, denom)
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
                            +{parseFloat(amountHuman).toLocaleString(undefined, {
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
        </div>
      );
    }

    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          My Vesting Dashboard
        </h1>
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

  // --- Active vesting state ---
  const denom = denominations[0];
  const vestedHuman = fromPlanck(vestingData.totalUnlocked.toString(), denom);
  const totalHuman = fromPlanck(vestingData.totalLocked.toString(), denom);
  const claimableHuman = fromPlanck(vestingData.claimable.toString(), denom);
  const progress = Math.round(vestingData.overallProgress);
  const scheduleCount = vestingData.schedules.length;

  const totalPerBlock = vestingData.schedules.reduce(
    (sum, s) => sum + s.perBlock,
    BigInt(0)
  );
  const perBlockHuman = fromPlanck(totalPerBlock.toString(), denom);
  const perDayHuman = fromPlanck(perBlockToPerDay(totalPerBlock).toString(), denom);

  const claimableUSD = price
    ? (parseFloat(claimableHuman) * price).toFixed(2)
    : null;

  const earliestStart = vestingData.schedules.reduce(
    (min, s) => (s.startingBlock < min ? s.startingBlock : min),
    vestingData.schedules[0].startingBlock
  );
  const latestEnd = vestingData.schedules.reduce(
    (max, s) => (s.endBlock > max ? s.endBlock : max),
    vestingData.schedules[0].endBlock
  );
  const startDate = new Date(
    Date.now() - (vestingData.currentBlock - earliestStart) * BLOCK_TIME_MS
  );
  const endDate = new Date(
    Date.now() + (latestEnd - vestingData.currentBlock) * BLOCK_TIME_MS
  );

  // Earliest completing schedule (still active)
  const earliestCompleting = vestingData.schedules
    .filter((s) => s.endBlock > vestingData.currentBlock)
    .sort((a, b) => a.endBlock - b.endBlock)[0];
  const blocksUntilEarliest = earliestCompleting
    ? Math.max(0, earliestCompleting.endBlock - vestingData.currentBlock)
    : 0;

  const handleClaim = async () => {
    await claim();
    vestingData.refetch();
  };

  return (
    <div className="container py-8 md:py-12 mx-auto">
      <h1 className="text-3xl md:text-4xl font-bold mb-8">
        My Vesting Dashboard
      </h1>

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
                    <Button variant="ghost" size="icon" className="h-6 w-6">
                      <Info className="h-4 w-4" />
                      <span className="sr-only">Info</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      Amount of {symbol} you can claim right now via vest()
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
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-4xl font-bold">
                {claimableUSD ? `$${claimableUSD}` : `${claimableHuman} ${symbol}`}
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

            <p className="text-xs text-muted-foreground mb-6">
              Vesting {perBlockHuman} {symbol}/block
              {scheduleCount > 1 && ` · ${scheduleCount} schedules`}
              {" "}· Total vested: {vestedHuman} {symbol}
            </p>

            <Alert className="mb-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <AlertDescription className="text-sm text-amber-700 dark:text-amber-400">
                Values are approximate calculations based on your vested amount
                per block.
              </AlertDescription>
            </Alert>

            <Button
              className="w-full"
              size="lg"
              onClick={handleClaim}
              disabled={claiming || vestingData.claimable === BigInt(0)}
            >
              {claiming
                ? "Claiming..."
                : vestingData.claimable > BigInt(0)
                  ? `Claim ${claimableHuman} ${symbol}`
                  : "Nothing to claim"}
            </Button>
          </CardContent>
        </Card>

        {/* Vesting Progress Card */}
        <Card className="shadow-card dark:shadow-card-dark">
          <CardHeader>
            <CardTitle>Vesting Progress</CardTitle>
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
                <span className="text-sm font-medium">Overall Progress</span>
                <span className="text-sm font-medium">{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Vesting Stream Card */}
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
              <p className="text-sm text-muted-foreground mb-1">Daily Vesting Rate</p>
              <p className="text-xl font-bold">
                {perDayHuman} {symbol}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {perBlockHuman} {symbol}/block
              </p>
            </div>
            <div className="text-center p-4 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Time Remaining</p>
              <p className="text-xl font-bold">
                {blocksToTimeRemaining(blocksUntilEarliest)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Until earliest schedule completes
              </p>
            </div>
            <div className="text-center p-4 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Active Schedules</p>
              <p className="text-xl font-bold">{scheduleCount}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Tokens unlock continuously every ~6s
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Row 3: Schedules Summary */}
      <Card className="shadow-card dark:shadow-card-dark mb-6">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Schedules</CardTitle>
          <Button variant="ghost" size="sm" asChild className="text-primary">
            <Link href="/app/vesting">
              View All
              <ChevronRight className="h-4 w-4 ml-1" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {vestingData.schedules.map((schedule) => {
              const label = getScheduleLabel(
                chainId,
                account.address,
                schedule.index
              );
              const color = getScheduleColor(schedule.index);
              const perDayStr = fromPlanck(
                perBlockToPerDay(schedule.perBlock).toString(),
                denom
              );

              return (
                <Link
                  key={schedule.index}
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
          </div>
        </CardContent>
      </Card>

      {/* Row 4: Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Button variant="outline" className="h-auto py-4 justify-start" asChild>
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
        <Button variant="outline" className="h-auto py-4 justify-start" asChild>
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
        {scheduleCount >= 2 && (
          <Button variant="outline" className="h-auto py-4 justify-start" asChild>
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
      </div>

      <VestingHistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        history={history}
        loading={historyLoading}
        error={null}
        symbol={symbol}
        denomination={denominations?.[0]}
        price={price}
        scheduleCount={scheduleCount}
      />
    </div>
  );
}
