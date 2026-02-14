"use client";

import { Wallet } from "lucide-react";
import { ConnectButton } from "@/components/wallet/connect-button";

export function ConnectPrompt() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
        <Wallet className="h-8 w-8 text-primary" />
      </div>
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Connect Your Wallet</h2>
        <p className="text-muted-foreground max-w-md">
          Connect your Polkadot wallet to view your vesting schedules, track
          progress, and claim vested tokens.
        </p>
      </div>
      <ConnectButton />
    </div>
  );
}
