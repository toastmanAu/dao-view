import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { Network } from "../ckb/network";
import type { Settings, SettingsStore } from "./types";

interface SettingsContextValue {
  settings: Settings;
  setRpcUrl: (network: Network, url: string | undefined) => void;
  clear: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({
  children,
  store,
}: {
  children: ReactNode;
  store: SettingsStore;
}) {
  const [settings, setSettings] = useState<Settings>(() => store.get());

  const setRpcUrl = useCallback(
    (network: Network, url: string | undefined) => {
      const next = store.setRpcUrl(network, url);
      setSettings(next);
    },
    [store],
  );

  const clear = useCallback(() => {
    store.clear();
    setSettings(store.get());
  }, [store]);

  return (
    <SettingsContext.Provider value={{ settings, setRpcUrl, clear }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
