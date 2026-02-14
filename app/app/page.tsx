"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Info,
  ChevronRight,
  Clock,
  TrendingUp,
  AlertCircle,
  Pencil,
  Check,
  CheckCircle2,
} from "lucide-react";
import { useAccount, useChain } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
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
import {
  getScheduleLabel,
  setScheduleLabel,
} from "@/lib/schedule-labels";

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AppPage() {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [editingLabel, setEditingLabel] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");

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

  // If not connected, show connect prompt
  if (!account) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <ConnectPrompt />
      </div>
    );
  }

  // Loading state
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

  // Error state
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

  // No active vesting schedules — show completed state or empty
  if (vestingData.schedules.length === 0) {
    // Still loading history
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

    // Has claim history — vesting was completed
    if (history.length > 0) {
      return (
        <div className="container py-8 md:py-12 mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-8">
            My Vesting Dashboard
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Vesting Complete Card */}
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

            {/* Claim History Card */}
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

    // No active vesting and no history at all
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

  const denom = denominations[0]; // Primary denomination (DOT/KSM)
  const vestedHuman = fromPlanck(vestingData.totalUnlocked.toString(), denom);
  const unvestedHuman = fromPlanck(vestingData.totalRemaining.toString(), denom);
  const totalHuman = fromPlanck(vestingData.totalLocked.toString(), denom);
  const claimableHuman = fromPlanck(vestingData.claimable.toString(), denom);
  const progress = Math.round(vestingData.overallProgress);

  // Per-block vesting rate (sum of all schedules)
  const totalPerBlock = vestingData.schedules.reduce(
    (sum, s) => sum + s.perBlock,
    BigInt(0)
  );
  const perBlockHuman = fromPlanck(totalPerBlock.toString(), denom);

  const claimableUSD = price
    ? (parseFloat(claimableHuman) * price).toFixed(2)
    : null;
  const unvestedUSD = price
    ? (parseFloat(unvestedHuman) * price).toFixed(2)
    : null;

  // Find earliest start and latest end for progress card
  const earliestStart = vestingData.schedules.reduce(
    (min, s) => (s.startingBlock < min ? s.startingBlock : min),
    vestingData.schedules[0].startingBlock
  );
  const latestEnd = vestingData.schedules.reduce(
    (max, s) => (s.endBlock > max ? s.endBlock : max),
    vestingData.schedules[0].endBlock
  );
  const BLOCK_TIME_MS = 6000;
  const startDate = new Date(
    Date.now() - (vestingData.currentBlock - earliestStart) * BLOCK_TIME_MS
  );
  const endDate = new Date(
    Date.now() + (latestEnd - vestingData.currentBlock) * BLOCK_TIME_MS
  );

  // Next vesting event: schedule with smallest future endBlock
  const nextEvent = vestingData.schedules
    .filter((s) => s.endBlock > vestingData.currentBlock)
    .sort((a, b) => a.endBlock - b.endBlock)[0];

  const handleClaim = async () => {
    await claim();
    vestingData.refetch();
  };

  const startEditing = (index: number) => {
    setEditValue(
      getScheduleLabel(chainId, account.address, index)
    );
    setEditingLabel(index);
  };

  const saveLabel = (index: number) => {
    if (editValue.trim()) {
      setScheduleLabel(chainId, account.address, index, editValue.trim());
    }
    setEditingLabel(null);
  };

  return (
    <div className="container py-8 md:py-12 mx-auto">
      <h1 className="text-3xl md:text-4xl font-bold mb-8">
        My Vesting Dashboard
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Total Vested Card */}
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
              {price && (
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {symbol} Price: ${price.toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            <p className="text-xs text-muted-foreground mb-6">
              Vesting {perBlockHuman} {symbol}/block &bull; Total vested: {vestedHuman} {symbol}
            </p>

            <div className="bg-muted/50 rounded-lg p-4 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-muted-foreground"></div>
                </div>
                <span className="text-sm font-medium">
                  Total Unvested &bull; {unvestedHuman} {symbol}
                </span>
              </div>
              <h3 className="text-2xl font-bold mb-4">
                {unvestedUSD ? `$${unvestedUSD}` : `${unvestedHuman} ${symbol}`}
              </h3>
              <Button
                variant="outline"
                className="w-full justify-between text-primary"
                asChild
              >
                <Link href="/app/vesting">
                  Vesting Schedule
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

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

      <div className="mb-8">
        <Tabs defaultValue="overview">
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="vesting">Vesting</TabsTrigger>
          </TabsList>
          <TabsContent value="overview">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {vestingData.schedules.map((schedule) => {
                const label = getScheduleLabel(
                  chainId,
                  account.address,
                  schedule.index
                );
                const unlockedStr = fromPlanck(
                  schedule.unlocked.toString(),
                  denom
                );
                const lockedStr = fromPlanck(
                  schedule.locked.toString(),
                  denom
                );
                const remainingStr = fromPlanck(
                  schedule.remaining.toString(),
                  denom
                );

                return (
                  <Card
                    key={schedule.index}
                    className="shadow-card dark:shadow-card-dark"
                  >
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        {editingLabel === schedule.index ? (
                          <div className="flex items-center gap-2 flex-1">
                            <Input
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") saveLabel(schedule.index);
                                if (e.key === "Escape") setEditingLabel(null);
                              }}
                              className="h-8 text-sm"
                              autoFocus
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 shrink-0"
                              onClick={() => saveLabel(schedule.index)}
                            >
                              <Check className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <>
                            {label}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => startEditing(schedule.index)}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">
                            Vesting Progress
                          </span>
                          <span className="text-sm font-medium">
                            {Math.round(schedule.progress)}%
                          </span>
                        </div>
                        <Progress
                          value={Math.round(schedule.progress)}
                          className="h-2"
                        />

                        <div className="flex justify-between items-center mt-4">
                          <div>
                            <p className="text-sm text-muted-foreground">
                              Vested
                            </p>
                            <p className="font-medium">
                              {unlockedStr} {symbol}
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="text-sm text-muted-foreground">
                              Total
                            </p>
                            <p className="font-medium">
                              {lockedStr} {symbol}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">
                              Remaining
                            </p>
                            <p className="font-medium">
                              {remainingStr} {symbol}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}

              {nextEvent && (
                <Card className="shadow-card dark:shadow-card-dark">
                  <CardHeader>
                    <CardTitle>Next Vesting Event</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                        <Clock className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-medium">
                          {getScheduleLabel(
                            chainId,
                            account.address,
                            nextEvent.index
                          )}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Fully vests on {formatDate(nextEvent.estimatedEndDate)}
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>Current</span>
                      <span>Target</span>
                    </div>
                    <div className="relative pt-2">
                      <Progress
                        value={Math.round(nextEvent.progress)}
                        className="h-2"
                      />
                      <div
                        className="absolute top-0 -translate-x-1/2 w-4 h-4 rounded-full bg-background border-2 border-primary"
                        style={{
                          left: `${Math.round(nextEvent.progress)}%`,
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-sm mt-2">
                      <span>
                        {fromPlanck(nextEvent.unlocked.toString(), denom)}{" "}
                        {symbol}
                      </span>
                      <span>
                        {fromPlanck(nextEvent.locked.toString(), denom)}{" "}
                        {symbol}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
          <TabsContent value="vesting">
            <Card className="shadow-card dark:shadow-card-dark">
              <CardContent className="p-6">
                <h3 className="text-lg font-medium mb-4">Vesting Schedules</h3>
                <p className="text-muted-foreground mb-4">
                  View all your vesting schedules and details.
                </p>

                <div className="space-y-4">
                  {vestingData.schedules.map((schedule) => {
                    const label = getScheduleLabel(
                      chainId,
                      account.address,
                      schedule.index
                    );
                    const unlockedStr = fromPlanck(
                      schedule.unlocked.toString(),
                      denom
                    );
                    const lockedStr = fromPlanck(
                      schedule.locked.toString(),
                      denom
                    );

                    return (
                      <Link
                        key={schedule.index}
                        href="/app/vesting"
                        className="block border rounded-lg p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <h3 className="font-medium">{label}</h3>
                            <p className="text-sm text-muted-foreground">
                              Block #{schedule.startingBlock}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-medium">
                              {unlockedStr}/{lockedStr} {symbol}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {Math.round(schedule.progress)}% Vested
                            </p>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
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
      />
    </div>
  );
}
