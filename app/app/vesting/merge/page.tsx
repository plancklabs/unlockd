"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, AlertCircle, Check } from "lucide-react";
import { useAccount, useChain } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ConnectPrompt } from "@/components/app/connect-prompt";
import { FormPageSkeleton } from "@/components/app/vesting-skeleton";

import { useClient } from "@/context/client";
import { useChainToken } from "@/hooks/use-chain-token";
import { useVesting } from "@/hooks/use-vesting";
import { useMergeSchedules } from "@/hooks/use-merge-schedules";
import { fromPlanck } from "@/lib/denominations";
import { getScheduleLabel } from "@/lib/schedule-labels";
import {
  perBlockToPerDay,
  getScheduleColor,
  calculateMergedSchedule,
  BLOCK_TIME_MS,
} from "@/lib/vesting-rates";

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function MergeSchedulesPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<number[]>([]);
  const [showPreview, setShowPreview] = useState(false);

  const { account } = useAccount();
  const { chain } = useChain();
  const { client, loading: clientLoading } = useClient();
  const { symbol, denominations } = useChainToken(client);
  const vestingData = useVesting(client, account?.address);
  const { merge, isPending } = useMergeSchedules(client);
  const chainId = chain?.genesisHash ?? "";

  if (!account) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <ConnectPrompt />
      </div>
    );
  }

  if (clientLoading || vestingData.loading) {
    return (
      <div className="container py-8 md:py-12 mx-auto max-w-3xl">
        <FormPageSkeleton />
      </div>
    );
  }

  if (vestingData.schedules.length < 2) {
    return (
      <div className="container py-8 md:py-12 mx-auto max-w-3xl">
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
              You need at least 2 vesting schedules to merge.
            </p>
            <Button className="mt-4" asChild>
              <Link href="/app/vesting">View Schedules</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const denom = denominations[0];

  const toggleSelection = (index: number) => {
    setSelected((prev) => {
      if (prev.includes(index)) {
        return prev.filter((i) => i !== index);
      }
      if (prev.length >= 2) {
        return [prev[1], index];
      }
      return [...prev, index];
    });
    setShowPreview(false);
  };

  const selectedSchedules = selected
    .map((idx) => vestingData.schedules.find((s) => s.index === idx))
    .filter(Boolean) as typeof vestingData.schedules;

  const mergedResult = selectedSchedules.length === 2
    ? calculateMergedSchedule(
        {
          locked: selectedSchedules[0].locked,
          perBlock: selectedSchedules[0].perBlock,
          startingBlock: selectedSchedules[0].startingBlock,
        },
        {
          locked: selectedSchedules[1].locked,
          perBlock: selectedSchedules[1].perBlock,
          startingBlock: selectedSchedules[1].startingBlock,
        },
        vestingData.currentBlock
      )
    : null;

  const handlePreview = () => setShowPreview(true);

  const handleMerge = async () => {
    if (selected.length !== 2) return;
    const success = await merge(selected[0], selected[1]);
    if (success) {
      router.push("/app/vesting");
    }
  };

  return (
    <div className="container py-8 md:py-12 mx-auto max-w-3xl">
      <Link
        href="/app/vesting"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Schedules
      </Link>

      <h1 className="text-2xl md:text-3xl font-bold mb-6">
        Merge Schedules
      </h1>

      {!showPreview ? (
        <>
          <p className="text-muted-foreground mb-4">
            Select two schedules to merge into one.
          </p>

          <div className="grid grid-cols-1 gap-3 mb-6">
            {vestingData.schedules.map((schedule) => {
              const label = getScheduleLabel(
                chainId,
                account.address,
                schedule.index
              );
              const color = getScheduleColor(schedule.index);
              const isSelected = selected.includes(schedule.index);
              const remainingStr = fromPlanck(
                schedule.remaining.toString(),
                denom
              );
              const perDayStr = fromPlanck(
                perBlockToPerDay(schedule.perBlock).toString(),
                denom
              );

              return (
                <Card
                  key={schedule.index}
                  className={`shadow-card dark:shadow-card-dark cursor-pointer transition-all ${
                    isSelected
                      ? "ring-2 ring-primary bg-primary/5"
                      : "hover:bg-muted/30"
                  }`}
                  onClick={() => toggleSelection(schedule.index)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <div>
                          <p className="font-medium">{label}</p>
                          <p className="text-sm text-muted-foreground">
                            Remaining: {remainingStr} {symbol}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground">
                          {perDayStr} {symbol}/day
                        </span>
                        {isSelected && (
                          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                            <Check className="h-4 w-4 text-primary-foreground" />
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Button
            className="w-full"
            size="lg"
            disabled={selected.length !== 2}
            onClick={handlePreview}
          >
            Preview Merge
          </Button>
        </>
      ) : (
        <>
          {/* Preview step */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {selectedSchedules.map((schedule) => {
              const label = getScheduleLabel(
                chainId,
                account.address,
                schedule.index
              );
              const color = getScheduleColor(schedule.index);
              const remainingStr = fromPlanck(
                schedule.remaining.toString(),
                denom
              );
              const perBlockHuman = fromPlanck(
                schedule.perBlock.toString(),
                denom
              );
              const perDayStr = fromPlanck(
                perBlockToPerDay(schedule.perBlock).toString(),
                denom
              );
              const endDate = schedule.estimatedEndDate;

              return (
                <Card
                  key={schedule.index}
                  className="shadow-card dark:shadow-card-dark"
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      {label}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Remaining</span>
                      <span className="font-medium">
                        {remainingStr} {symbol}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Per Block</span>
                      <span>{perBlockHuman}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Per Day</span>
                      <span>{perDayStr}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">End Date</span>
                      <span>{formatDate(endDate)}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {/* Merged result */}
            {mergedResult && (
              <Card className="shadow-card dark:shadow-card-dark border-primary/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-primary">
                    Merged Result
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Locked</span>
                    <span className="font-medium">
                      {fromPlanck(mergedResult.locked.toString(), denom)}{" "}
                      {symbol}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Per Block</span>
                    <span>
                      {fromPlanck(mergedResult.perBlock.toString(), denom)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Per Day</span>
                    <span>
                      {fromPlanck(
                        perBlockToPerDay(mergedResult.perBlock).toString(),
                        denom
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">End Date</span>
                    <span>
                      {formatDate(
                        new Date(
                          Date.now() +
                            (mergedResult.endBlock - vestingData.currentBlock) *
                              BLOCK_TIME_MS
                        )
                      )}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <Alert className="mb-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-sm text-amber-700 dark:text-amber-400">
              The merged schedule uses the longest timeline of both schedules.
              The per-block rate may be lower than either individual schedule.
            </AlertDescription>
          </Alert>

          <p className="text-xs text-muted-foreground mb-6">
            Actual values may differ slightly due to on-chain rounding.
          </p>

          <div className="flex gap-3">
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              onClick={() => setShowPreview(false)}
            >
              Back
            </Button>
            <Button
              size="lg"
              className="flex-1"
              disabled={isPending}
              onClick={handleMerge}
            >
              {isPending ? "Merging..." : "Confirm Merge"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
