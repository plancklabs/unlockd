"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  AlertCircle,
  Plus,
  ChevronRight,
  Shield,
} from "lucide-react";
import { useAccount, useChain } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConnectPrompt } from "@/components/app/connect-prompt";
import { VestingPageSkeleton } from "@/components/app/vesting-skeleton";

import { useClient } from "@/context/client";
import { useChainToken } from "@/hooks/use-chain-token";
import { useVaultAdmin } from "@/hooks/use-vault-admin";
import { fromPlanck } from "@/lib/denominations";
import { hasVaultOnChain } from "@/lib/vault";
import {
  vaultScheduleStatus,
  formatVaultDate,
  formatVaultDateStr,
} from "@/lib/vault-utils";

export default function CreatedSchedulesPage() {
  const [revokingId, setRevokingId] = useState<bigint | null>(null);
  const [acceleratingId, setAcceleratingId] = useState<bigint | null>(null);
  const [accelDays, setAccelDays] = useState("");

  const { account } = useAccount();
  const { chain } = useChain();
  const { client, loading: clientLoading } = useClient();
  const { symbol, denominations } = useChainToken(client);
  const chainId = chain?.genesisHash ?? "";
  const vaultEnabled = hasVaultOnChain(chainId);

  const {
    adminSchedules,
    loading,
    error,
    revoke,
    accelerate,
    isPending,
  } = useVaultAdmin(client, account?.address, chainId);

  if (!account) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <ConnectPrompt />
      </div>
    );
  }

  if (!vaultEnabled) {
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
              Vault contracts are not available on this chain.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (clientLoading || loading) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          Schedules You Created
        </h1>
        <VestingPageSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <Link
          href="/app/vesting"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Schedules
        </Link>
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          Schedules You Created
        </h1>
        <Alert className="bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800">
          <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
          <AlertDescription className="text-sm text-red-700 dark:text-red-400">
            {error}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const denom = denominations?.[0];

  if (adminSchedules.length === 0) {
    return (
      <div className="container py-8 md:py-12 mx-auto">
        <Link
          href="/app/vesting"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Schedules
        </Link>
        <h1 className="text-3xl md:text-4xl font-bold mb-8">
          Schedules You Created
        </h1>
        <Card className="shadow-card dark:shadow-card-dark">
          <CardContent className="p-12 text-center">
            <p className="text-lg text-muted-foreground mb-4">
              You haven&apos;t created any vault schedules yet.
            </p>
            <Button asChild>
              <Link href="/app/vesting/create">
                <Plus className="h-4 w-4 mr-2" />
                Create Vault Schedule
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleRevoke = async (scheduleId: bigint) => {
    setRevokingId(scheduleId);
    await revoke(scheduleId);
    setRevokingId(null);
  };

  const handleAccelerate = async (scheduleId: bigint) => {
    const days = parseFloat(accelDays);
    if (isNaN(days) || days <= 0) return;
    const newDurationSeconds = BigInt(Math.floor(days * 86400));
    setAcceleratingId(null);
    await accelerate(scheduleId, newDurationSeconds);
    setAccelDays("");
  };

  return (
    <div className="container py-8 md:py-12 mx-auto">
      <Link
        href="/app/vesting"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Schedules
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <h1 className="text-3xl md:text-4xl font-bold">
          Schedules You Created
        </h1>
        <Button variant="outline" size="sm" asChild>
          <Link href="/app/vesting/create">
            <Plus className="h-4 w-4 mr-1" />
            Create New
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {adminSchedules.map((vs) => {
          const status = vaultScheduleStatus(
            vs.startTime,
            vs.cliffDuration,
            vs.vestingDuration,
            vs.revoked
          );
          const isSettled = status === "complete" || status === "revoked";
          const totalStr = denom
            ? fromPlanck(vs.totalAmount.toString(), denom)
            : "—";
          const beneficiaryShort = `${vs.beneficiary.slice(0, 6)}...${vs.beneficiary.slice(-4)}`;
          const currentDurationDays = Math.floor(
            Number(vs.vestingDuration) / 86400
          );
          const cliffDays = Math.floor(Number(vs.cliffDuration) / 86400);

          return (
            <Card
              key={vs.id.toString()}
              className={`shadow-card dark:shadow-card-dark ${isSettled ? "opacity-60" : ""}`}
            >
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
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
                          Starts{" "}
                          {formatVaultDateStr(formatVaultDate(vs.startTime))}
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
                      {status === "revoked" && (
                        <Badge className="bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-0 text-xs">
                          Revoked
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Beneficiary: {beneficiaryShort}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="font-medium">
                        {totalStr} {symbol}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {Math.round(vs.progress)}% Vested
                      </p>
                    </div>
                    <Link href={`/app/vesting/vault/${vs.id}`}>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </Link>
                  </div>
                </div>

                <Progress
                  value={Math.round(vs.progress)}
                  className="h-2 mb-3"
                />

                {/* Actions — hidden for settled schedules */}
                {!isSettled && (
                  <div className="flex items-center gap-2 pt-2 border-t">
                    {vs.revocable && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRevoke(vs.id)}
                          disabled={isPending || revokingId !== null}
                        >
                          {revokingId === vs.id ? "Revoking..." : "Revoke"}
                        </Button>
                      )}
                    {(
                      <>
                        {acceleratingId === vs.id ? (
                          <div className="flex items-center gap-2 flex-1">
                            <div className="flex-1">
                              <Label className="text-xs text-muted-foreground">
                                New total duration (days). Current:{" "}
                                {currentDurationDays}d
                                {cliffDays > 0 && `, Cliff: ${cliffDays}d`}
                              </Label>
                              <Input
                                type="text"
                                inputMode="decimal"
                                placeholder={`< ${currentDurationDays}`}
                                value={accelDays}
                                onChange={(e) => setAccelDays(e.target.value)}
                                className="h-8 mt-1"
                              />
                            </div>
                            <div className="flex gap-1 mt-5">
                              <Button
                                size="sm"
                                onClick={() => handleAccelerate(vs.id)}
                                disabled={
                                  isPending ||
                                  !accelDays ||
                                  parseFloat(accelDays) <= cliffDays ||
                                  parseFloat(accelDays) >= currentDurationDays
                                }
                              >
                                Confirm
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setAcceleratingId(null);
                                  setAccelDays("");
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setAcceleratingId(vs.id)}
                          >
                            Accelerate
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
