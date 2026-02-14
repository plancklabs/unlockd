"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { KeyRound, Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";
import { useAccount } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ConnectButton } from "@/components/wallet/connect-button";
import { ChainSelector } from "@/components/wallet/chain-selector";

export function AppHeader() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { account } = useAccount();

  useEffect(() => {
    setMounted(true);
  }, []);

  const navItems = [
    { name: "Overview", href: "/app" },
    { name: "Vesting", href: "/app/vesting" },
  ];

  return (
    <header className="w-full bg-white dark:bg-[#1E1A2A] border-b border-slate-200/50 dark:border-slate-800/50 shadow-sm">
      <div className="container mx-auto">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" />
            <Link href="/" className="font-manrope text-xl font-bold">
              Unlockd
            </Link>
          </div>

          <nav className="flex items-center justify-center">
            <div className="flex">
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/app" && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      "text-sm font-medium px-4 py-5 border-b-2 transition-colors",
                      isActive
                        ? "border-primary text-primary"
                        : "border-transparent hover:text-primary hover:border-primary/30"
                    )}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </nav>

          <div className="flex items-center gap-3">
            {account && <ChainSelector />}
            <ConnectButton />

            {mounted && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="rounded-full"
                aria-label="Toggle theme"
              >
                <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Toggle theme</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
