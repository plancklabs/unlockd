"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Pencil, Check, AlertCircle } from "lucide-react";
import { useAccount, useChain } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CircularProgress } from "@/components/app/circular-progress";
import { ConnectPrompt } from "@/components/app/connect-prompt";
import { ScheduleDetailSkeleton } from "@/components/app/vesting-skeleton";

import { useClient } from "@/context/client";
import { useChainToken } from "@/hooks/use-chain-token";
import { useVesting } from "@/hooks/use-vesting";
import { fromPlanck } from "@/lib/denominations";
import {
  getScheduleLabel,
  setScheduleLabel,
} from "@/lib/schedule-labels";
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

export default function ScheduleDetailPage() {
  const params = useParams();
  const scheduleIndex = Number(params.index);

  const [editingLabel, setEditingLabel] = useState(false);
  const [editValue, setEditValue] = useState("");

  const { account } = useAccount();
  const { chain } = useChain();
  const { client, loading: clientLoading } = useClient();
  const { symbol, denominations } = useChainToken(client);
  const vestingData = useVesting(client, account?.address);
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
      <div className="container py-8 md:py-12 mx-auto">
        <ScheduleDetailSkeleton />
      </div>
    );
  }

  if (vestingData.error) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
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
            {vestingData.error}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const schedule = vestingData.schedules.find((s) => s.index === scheduleIndex);

  if (isNaN(scheduleIndex) || !schedule) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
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
              Schedule not found. It may have been completed or merged.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const denom = denominations[0];
  const label = getScheduleLabel(chainId, account.address, schedule.index);
  const color = getScheduleColor(schedule.index);

  const vestedStr = fromPlanck(schedule.unlocked.toString(), denom);
  const totalStr = fromPlanck(schedule.locked.toString(), denom);
  const remainingStr = fromPlanck(schedule.remaining.toString(), denom);
  const perBlockStr = fromPlanck(schedule.perBlock.toString(), denom);
  const perDayStr = fromPlanck(perBlockToPerDay(schedule.perBlock).toString(), denom);

  const blocksRemaining = Math.max(0, schedule.endBlock - vestingData.currentBlock);
  const timeRemaining = blocksToTimeRemaining(blocksRemaining);

  const startDate = new Date(
    Date.now() - (vestingData.currentBlock - schedule.startingBlock) * BLOCK_TIME_MS
  );

  const startEditing = () => {
    setEditValue(label);
    setEditingLabel(true);
  };

  const saveLabel = () => {
    if (editValue.trim()) {
      setScheduleLabel(chainId, account.address, schedule.index, editValue.trim());
    }
    setEditingLabel(false);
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

      {/* Header with color dot + editable label */}
      <div className="flex items-center gap-3 mb-6">
        <div
          className="w-4 h-4 rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
        {editingLabel ? (
          <div className="flex items-center gap-2 flex-1">
            <Input
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveLabel();
                if (e.key === "Escape") setEditingLabel(false);
              }}
              className="h-9 text-lg font-bold"
              autoFocus
            />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={saveLabel}
            >
              <Check className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-bold">{label}</h1>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={startEditing}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          </div>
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
              progressColor={color}
            />
            <p className="mt-3 text-sm text-muted-foreground">
              {timeRemaining} remaining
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

          {/* Rates */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Daily Rate</p>
              <p className="font-semibold">
                {perDayStr} {symbol}/day
              </p>
            </div>
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Per Block Rate</p>
              <p className="font-semibold text-sm">
                {perBlockStr} {symbol}/block
              </p>
            </div>
          </div>

          {/* Block info */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Start Block</p>
              <p className="font-semibold text-sm">#{schedule.startingBlock.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">End Block</p>
              <p className="font-semibold text-sm">#{schedule.endBlock.toLocaleString()}</p>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">~Start Date</p>
              <p className="font-semibold text-sm">{formatDate(startDate)}</p>
            </div>
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">~End Date</p>
              <p className="font-semibold text-sm">{formatDate(schedule.estimatedEndDate)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
