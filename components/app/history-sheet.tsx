"use client";

import { X, Loader2, ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { fromPlanck, type Denomination } from "@/lib/denominations";
import type { VestingHistoryItem } from "@/lib/api/subscan";

interface VestingHistorySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  history: VestingHistoryItem[];
  loading: boolean;
  error: string | null;
  symbol: string;
  denomination: Denomination | undefined;
  price: number | null;
  scheduleCount?: number;
}

export function VestingHistorySheet({
  open,
  onOpenChange,
  history,
  loading,
  error,
  symbol,
  denomination,
  price,
  scheduleCount,
}: VestingHistorySheetProps) {
  // Sum up total claimed across all vest() calls
  const totalClaimedPlanck = history.reduce((sum, item) => {
    if (item.unlockedPlanck) return sum + BigInt(item.unlockedPlanck);
    return sum;
  }, BigInt(0));
  const totalClaimedHuman = denomination
    ? fromPlanck(totalClaimedPlanck.toString(), denomination)
    : "0";
  const totalClaimedUsd = price
    ? (parseFloat(totalClaimedHuman) * price).toFixed(2)
    : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md overflow-y-auto">
        <SheetHeader className="mb-4">
          <SheetTitle className="text-xl">Claim History</SheetTitle>
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-4 top-4"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </Button>
        </SheetHeader>

        {/* Summary Card */}
        {history.length > 0 && (
          <div className="rounded-lg bg-muted/50 p-4 mb-6">
            <div className="text-sm text-muted-foreground mb-1">
              Total Claimed ({history.length} transaction{history.length !== 1 ? "s" : ""})
            </div>
            <div className="text-2xl font-semibold">
              {parseFloat(totalClaimedHuman).toLocaleString(undefined, {
                maximumFractionDigits: 4,
              })}{" "}
              {symbol}
            </div>
            {totalClaimedUsd && (
              <div className="text-sm text-muted-foreground mt-0.5">
                ${parseFloat(totalClaimedUsd).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
            )}
            {scheduleCount != null && scheduleCount > 1 ? (
              <p className="text-xs text-muted-foreground mt-2">
                Each claim covers all {scheduleCount} vesting schedules at once.
              </p>
            ) : null}
          </div>
        )}

        <div className="space-y-1">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive text-center py-8">
              {error}
            </p>
          )}

          {!loading && !error && history.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              No vesting claim history found.
            </p>
          )}

          {history.map((item, index) => {
            const chainLabel = item.subscanNetwork.includes("assethub")
              ? "Asset Hub"
              : "Relay Chain";

            const amountHuman =
              item.unlockedPlanck && denomination
                ? fromPlanck(item.unlockedPlanck, denomination)
                : null;
            const amountUsd =
              amountHuman && price
                ? (parseFloat(amountHuman) * price).toFixed(2)
                : null;

            return (
              <a
                key={index}
                href={`${item.subscanUrl}/extrinsic/${item.extrinsicHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors group"
              >
                {/* Status indicator */}
                <div className="mt-1.5 flex-shrink-0">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      item.success ? "bg-green-500" : "bg-red-500"
                    }`}
                  />
                </div>

                {/* Main content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium">
                      {item.date.toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    {amountHuman && (
                      <span className="text-sm font-semibold tabular-nums">
                        +{parseFloat(amountHuman).toLocaleString(undefined, {
                          maximumFractionDigits: 2,
                        })}{" "}
                        {symbol}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline justify-between gap-2 mt-0.5">
                    <span className="text-xs text-muted-foreground">
                      Vesting Claimed · {chainLabel}
                    </span>
                    {amountUsd && (
                      <span className="text-xs text-muted-foreground tabular-nums">
                        ${parseFloat(amountUsd).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    )}
                  </div>
                </div>

                {/* External link icon */}
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity mt-1 flex-shrink-0" />
              </a>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
