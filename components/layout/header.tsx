"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, KeyRound, Wallet, Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";
import { useConnectModal } from "@luno-kit/ui";
import { useAccount } from "@luno-kit/react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const navItems = [
  { name: "Features", href: "/#features" },
  { name: "How it Works", href: "/#how-it-works" },
  { name: "FAQ", href: "/#faq" },
];

export function LandingHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { open: openConnectModal } = useConnectModal();
  const { account } = useAccount();
  const router = useRouter();
  const pendingRedirect = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Redirect to /app after successful wallet connection.
  // This must be an effect because openConnectModal is fire-and-forget
  // (no promise/callback), so we watch the account state change.
  useEffect(() => {
    if (account && pendingRedirect.current) {
      pendingRedirect.current = false;
      router.push("/app");
    }
  }, [account, router]);

  const handleConnect = () => {
    if (account) {
      router.push("/app");
    } else {
      pendingRedirect.current = true;
      openConnectModal?.();
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto rounded-full backdrop-blur-md bg-white/70 dark:bg-[#1E1A2A]/70 border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
          <div className="flex h-16 items-center justify-between px-6">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" />
              <Link href="/" className="font-manrope text-xl font-bold">
                Unlockd
              </Link>
            </div>

            <nav className="hidden md:flex items-center justify-center">
              <div className="flex space-x-8">
                {navItems.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="text-sm font-medium transition-colors hover:text-primary"
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            </nav>

            <div className="flex items-center gap-3">
              <div className="relative group">
                <div className="absolute -inset-[2px] bg-gradient-to-r from-[#FF2670] to-[#7916F3] rounded-lg opacity-25 blur-md transition-all duration-500 group-hover:opacity-75 group-hover:blur-lg" />
                <Button
                  variant="outline"
                  className="relative w-full bg-black hover:bg-black text-white hover:text-white border-0 flex items-center gap-0 p-0 overflow-hidden rounded-full"
                  onClick={handleConnect}
                >
                  <div className="flex items-center justify-center px-3 py-2 border-r border-white/20">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <span className="px-3 py-2">
                    {account ? "Launch App" : "Connect Wallet"}
                  </span>
                </Button>
              </div>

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

              <div className="md:hidden ml-1">
                <Sheet open={isOpen} onOpenChange={setIsOpen}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <Menu className="h-5 w-5" />
                      <span className="sr-only">Toggle menu</span>
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="right">
                    <div className="flex flex-col gap-6 mt-8">
                      {navItems.map((item) => (
                        <Link
                          key={item.name}
                          href={item.href}
                          className="text-lg font-medium transition-colors hover:text-primary"
                          onClick={() => setIsOpen(false)}
                        >
                          {item.name}
                        </Link>
                      ))}
                      <Button
                        className="mt-2"
                        onClick={() => {
                          setIsOpen(false);
                          handleConnect();
                        }}
                      >
                        {account ? "Launch App" : "Connect Wallet"}
                      </Button>
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
