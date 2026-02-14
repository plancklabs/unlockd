import type React from "react";
import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import { Toaster } from "sonner";

import { ThemeProvider } from "@/components/theme-provider";
import { WalletProvider } from "@/components/wallet/wallet-provider";
import { ClientProvider } from "@/context/client";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: "Unlockd - Your key to seamless vesting in DOT",
  description: "Track and claim your Polkadot vesting with ease",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${manrope.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <WalletProvider>
            <ClientProvider>
              <div className="min-h-screen bg-[#FDFBFF] dark:bg-[#100C14]">
                {children}
                <Toaster position="bottom-right" />
              </div>
            </ClientProvider>
          </WalletProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
