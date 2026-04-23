import { useMemo, useRef, useState } from "react";
import { ManualCalculator } from "./components/ManualCalculator";
import { ForecastPanel } from "./components/ForecastPanel";
import { LookupForm } from "./components/LookupForm";
import { Dashboard } from "./components/Dashboard";
import { SettingsPanel } from "./components/SettingsPanel";
import { createClient } from "./lib/ckb/client";
import { createLocalStorageHeaderCache } from "./lib/ckb/header-cache";
import type { ClientFacade, DaoDepositInfo } from "./lib/ckb/types";
import type { Network } from "./lib/ckb/network";
import { RegistryProvider } from "./lib/registry/context";
import { createLocalRegistry } from "./lib/registry/local";
import { SettingsProvider, useSettings } from "./lib/settings/context";
import { createLocalSettingsStore } from "./lib/settings/storage";

export function App() {
  const browserStorage = typeof window !== "undefined" ? window.localStorage : undefined;

  const cache = useRef(
    browserStorage ? createLocalStorageHeaderCache(browserStorage) : undefined,
  ).current;

  const registry = useRef(
    browserStorage ? createLocalRegistry(browserStorage) : undefined,
  ).current;

  const settingsStore = useRef(
    browserStorage ? createLocalSettingsStore(browserStorage) : undefined,
  ).current;

  if (!registry || !settingsStore) {
    return (
      <div className="p-6 text-slate-100">DAO View requires a browser environment.</div>
    );
  }

  return (
    <SettingsProvider store={settingsStore}>
      <RegistryProvider registry={registry}>
        <AppShell cache={cache} />
      </RegistryProvider>
    </SettingsProvider>
  );
}

function AppShell({
  cache,
}: {
  cache: Parameters<typeof createClient>[0]["cache"];
}) {
  const { settings } = useSettings();
  const [network, setNetwork] = useState<Network>("mainnet");
  const [prefill, setPrefill] = useState<DaoDepositInfo | null>(null);

  const mainnetClient = useMemo(
    () => createClient({ network: "mainnet", cache, customRpcUrl: settings.rpcUrls.mainnet }),
    [cache, settings.rpcUrls.mainnet],
  );
  const testnetClient = useMemo(
    () => createClient({ network: "testnet", cache, customRpcUrl: settings.rpcUrls.testnet }),
    [cache, settings.rpcUrls.testnet],
  );

  const getClient = (n: Network): ClientFacade =>
    n === "mainnet" ? mainnetClient : testnetClient;

  const activeClient = getClient(network);

  const handleSelect = (info: DaoDepositInfo) => {
    setPrefill(info);
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <div>
          <h1 className="text-xl font-semibold">DAO View</h1>
          <p className="text-sm text-slate-400">Nervos DAO deposit tracker</p>
        </div>
        <NetworkToggle network={network} onChange={setNetwork} />
      </header>
      <main className="mx-auto max-w-3xl space-y-12 px-6 py-8">
        <Dashboard getClient={getClient} onSelect={handleSelect} />
        <LookupForm client={activeClient} network={network} onResult={setPrefill} />
        <ManualCalculator prefill={prefill} />
        <ForecastPanel prefill={prefill} />
        <SettingsPanel />
      </main>
    </div>
  );
}

interface NetworkToggleProps {
  network: Network;
  onChange: (n: Network) => void;
}

function NetworkToggle({ network, onChange }: NetworkToggleProps) {
  return (
    <div className="flex items-center gap-1 rounded border border-slate-700 p-0.5 text-xs">
      {(["mainnet", "testnet"] as const).map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className={`rounded px-3 py-1 ${network === n ? "bg-slate-700 text-slate-100" : "text-slate-400"}`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
