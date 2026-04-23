import { useMemo, useRef, useState } from "react";
import { ManualCalculator } from "./components/ManualCalculator";
import { ForecastPanel } from "./components/ForecastPanel";
import { LookupForm } from "./components/LookupForm";
import { createClient } from "./lib/ckb/client";
import { createLocalStorageHeaderCache } from "./lib/ckb/header-cache";
import type { Network } from "./lib/ckb/network";
import type { DaoDepositInfo } from "./lib/ckb/types";

export function App() {
  const [network, setNetwork] = useState<Network>("mainnet");
  const [prefill, setPrefill] = useState<DaoDepositInfo | null>(null);

  const cache = useRef(
    typeof window !== "undefined" ? createLocalStorageHeaderCache(window.localStorage) : undefined,
  ).current;

  const client = useMemo(() => createClient({ network, cache }), [network, cache]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <div>
          <h1 className="text-xl font-semibold">DAO View</h1>
          <p className="text-sm text-slate-400">Nervos DAO deposit tracker</p>
        </div>
        <NetworkToggle network={network} onChange={setNetwork} />
      </header>
      <main className="mx-auto max-w-3xl px-6 py-8">
        <LookupForm client={client} network={network} onResult={setPrefill} />
        <ManualCalculator prefill={prefill} />
        <ForecastPanel prefill={prefill} />
      </main>
    </div>
  );
}

function NetworkToggle({
  network,
  onChange,
}: {
  network: Network;
  onChange: (n: Network) => void;
}) {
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
