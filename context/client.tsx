"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  ReactNode,
} from "react";
import { DedotClient, WsProvider } from "dedot";
import { useChain } from "@luno-kit/react";

// Default to Asset Hub RPC since balances/vesting migrated there (Nov 2024)
const DEFAULT_RPC = "wss://polkadot-asset-hub-rpc.polkadot.io";

export interface ClientContextValue {
  client: DedotClient | null;
  loading: boolean;
}

const ClientContext = createContext<ClientContextValue>({
  client: null,
  loading: true,
});

export const useClient = () => useContext(ClientContext);

export const ClientProvider = ({ children }: { children: ReactNode }) => {
  const [client, setClient] = useState<DedotClient | null>(null);
  const [loading, setLoading] = useState(true);
  const clientRef = useRef<DedotClient | null>(null);

  const { chain } = useChain();
  const rpcUrl = chain?.rpcUrls?.webSocket?.[0] ?? DEFAULT_RPC;

  useEffect(() => {
    let cancelled = false;

    const prevClient = clientRef.current;
    clientRef.current = null;

    setClient(null);
    setLoading(true);

    const connect = async () => {
      if (prevClient) {
        setTimeout(() => {
          prevClient.disconnect().catch(() => {});
        }, 100);
      }

      if (cancelled) return;

      try {
        const newClient = await DedotClient.new(
          new WsProvider(rpcUrl)
        );
        if (cancelled) {
          newClient.disconnect().catch(() => {});
          return;
        }
        clientRef.current = newClient;
        setClient(newClient);
      } catch (error) {
        console.error("Error connecting to chain:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    connect();

    return () => {
      cancelled = true;
    };
  }, [rpcUrl]);

  return (
    <ClientContext.Provider value={{ client, loading }}>
      {children}
    </ClientContext.Provider>
  );
};
