"use client";

import { useState, createContext, useContext, ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LunoKitProvider } from "@luno-kit/ui";
import { walletConfig } from "@/config/wallet";

const LunoKitAvailableContext = createContext<boolean>(false);

export function useLunoKitAvailable(): boolean {
  return useContext(LunoKitAvailableContext);
}

const lunoTheme = {
  autoMode: true,
  light: {
    colors: {
      accentColor: "#7B3FE4",
      connectButtonBackground: "#000000",
      connectButtonInnerBackground: "#000000",
      connectButtonText: "#ffffff",
      modalBackground: "#ffffff",
      modalBackdrop: "rgba(0, 0, 0, 0.5)",
      modalBorder: "#e5e5e5",
      modalText: "#0a0a0a",
      modalTextSecondary: "#737373",
      walletSelectItemBackground: "#f5f5f5",
      walletSelectItemBackgroundHover: "#e5e5e5",
      walletSelectItemText: "#0a0a0a",
      separatorLine: "#e5e5e5",
    },
    fonts: {
      body: "var(--font-inter), system-ui, sans-serif",
    },
    radii: {
      modal: "12px",
      connectButton: "8px",
      walletSelectItem: "8px",
    },
  },
  dark: {
    colors: {
      accentColor: "#a855f7",
      connectButtonBackground: "#000000",
      connectButtonInnerBackground: "#000000",
      connectButtonText: "#ffffff",
      modalBackground: "#1E1A2A",
      modalBackdrop: "rgba(0, 0, 0, 0.7)",
      modalBorder: "#2d2640",
      modalText: "#fafafa",
      modalTextSecondary: "#a3a3a3",
      walletSelectItemBackground: "#261f36",
      walletSelectItemBackgroundHover: "#2d2640",
      walletSelectItemText: "#fafafa",
      separatorLine: "#2d2640",
    },
    fonts: {
      body: "var(--font-inter), system-ui, sans-serif",
    },
    radii: {
      modal: "12px",
      connectButton: "8px",
      walletSelectItem: "8px",
    },
  },
} as const;

export function WalletProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <LunoKitProvider config={walletConfig} theme={lunoTheme}>
        <LunoKitAvailableContext.Provider value={true}>
          {children}
        </LunoKitAvailableContext.Provider>
      </LunoKitProvider>
    </QueryClientProvider>
  );
}
