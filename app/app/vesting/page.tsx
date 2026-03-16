"use client";

import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Plus,
  Merge,
} from "lucide-react";
import { useAccount, useChain } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ConnectPrompt } from "@/components/app/connect-prompt";
import { VestingPageSkeleton } from "@/components/app/vesting-skeleton";

import { useClient } from "@/context/client";
import { useChainToken } from "@/hooks/use-chain-token";
import { useVesting } from "@/hooks/use-vesting";
import { useVestingConstants } from "@/hooks/use-vesting-constants";
import { useVestingHistory } from "@/hooks/use-vesting-history";
import { fromPlanck } from "@/lib/denominations";
import { getChainInfo, getHistoryNetworks } from "@/lib/chain-utils";
import { getScheduleLabel } from "@/lib/schedule-labels";
import {
  perBlockToPerDay,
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
          Vesting Schedules
        </h1>
        <VestingPageSkeleton />
      </div>
    );
  }

  if (vestingData.error) {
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

  if (vestingData.schedules.length === 0) {
    if (historyLoading) {
      return (
        <div className="container py-8 md:py-12 mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-8">
            Vesting Schedules
          </h1>
          <VestingPageSkeleton />
        </div>
      );
    }

    if (history.length > 0) {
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

    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          Vesting Schedules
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

  const denom = denominations[0];
  const scheduleCount = vestingData.schedules.length;

  return (
    <div className="container py-8 md:py-12 mx-auto">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl md:text-4xl font-bold">Vesting Schedules</h1>
          <span className="text-sm text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-full">
            {scheduleCount} of {maxVestingSchedules} slots
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/app/vesting/create">
              <Plus className="h-4 w-4 mr-1" />
              Create Transfer
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            asChild
            disabled={scheduleCount < 2}
          >
            <Link
              href={scheduleCount >= 2 ? "/app/vesting/merge" : "#"}
              className={scheduleCount < 2 ? "pointer-events-none opacity-50" : ""}
            >
              <Merge className="h-4 w-4 mr-1" />
              Merge
            </Link>
          </Button>
        </div>
      </div>

      {/* Schedule cards */}
      <div className="grid grid-cols-1 gap-4">
        {vestingData.schedules.map((schedule) => {
          const label = getScheduleLabel(
            chainId,
            account.address,
            schedule.index
          );
          const color = getScheduleColor(schedule.index);
          const vestedStr = fromPlanck(schedule.unlocked.toString(), denom);
          const totalStr = fromPlanck(schedule.locked.toString(), denom);
          const perDayStr = fromPlanck(
            perBlockToPerDay(schedule.perBlock).toString(),
            denom
          );

          const startDate = new Date(
            Date.now() -
              (vestingData.currentBlock - schedule.startingBlock) * BLOCK_TIME_MS
          );

          return (
            <Link
              key={schedule.index}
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
      </div>
    </div>
  );
}
