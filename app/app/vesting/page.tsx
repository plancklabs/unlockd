"use client";

import { useState } from "react";
import { Pencil, Check, AlertCircle, CheckCircle2, ExternalLink } from "lucide-react";
import { useAccount, useChain } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ConnectPrompt } from "@/components/app/connect-prompt";
import { VestingPageSkeleton } from "@/components/app/vesting-skeleton";

import { useClient } from "@/context/client";
import { useChainToken } from "@/hooks/use-chain-token";
import { useVesting } from "@/hooks/use-vesting";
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

export default function VestingPage() {
  const [editingLabel, setEditingLabel] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");

  const { account } = useAccount();
  const { chain } = useChain();
  const { client, loading: clientLoading } = useClient();
  const { symbol, denominations } = useChainToken(client);
  const vestingData = useVesting(client, account?.address);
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
  const BLOCK_TIME_MS = 6000;

  const startEditing = (index: number) => {
    setEditValue(getScheduleLabel(chainId, account.address, index));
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
        Vesting Schedules
      </h1>

      <div className="grid grid-cols-1 gap-6">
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
          const lockedStr = fromPlanck(schedule.locked.toString(), denom);
          const remainingStr = fromPlanck(
            schedule.remaining.toString(),
            denom
          );
          const perBlockStr = fromPlanck(
            schedule.perBlock.toString(),
            denom
          );

          const startDate = new Date(
            Date.now() -
              (vestingData.currentBlock - schedule.startingBlock) *
                BLOCK_TIME_MS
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

                  <div className="grid grid-cols-3 gap-4 mt-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Vested</p>
                      <p className="font-medium">
                        {unlockedStr} {symbol}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground">Total</p>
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

                  <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Per Block Rate
                      </p>
                      <p className="font-medium text-sm">
                        {perBlockStr} {symbol}/block
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">
                        Start Block
                      </p>
                      <p className="font-medium text-sm">
                        #{schedule.startingBlock}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        ~Start Date
                      </p>
                      <p className="font-medium text-sm">
                        {formatDate(startDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">
                        ~End Date
                      </p>
                      <p className="font-medium text-sm">
                        {formatDate(schedule.estimatedEndDate)}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
