import type { ClientFacade, DaoDepositInfo } from "../lib/ckb/types";
import type { Network } from "../lib/ckb/network";
import { useRegistry } from "../lib/registry/context";
import { DepositRow } from "./DepositRow";

interface Props {
  getClient: (network: Network) => ClientFacade;
  onSelect: (info: DaoDepositInfo) => void;
}

export function Dashboard({ getClient, onSelect }: Props) {
  const { entries } = useRegistry();

  if (entries.length === 0) {
    return (
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Tracked deposits</h2>
        <p className="rounded border border-dashed border-slate-800 p-6 text-center text-sm text-slate-500">
          No deposits tracked yet. Use the lookup below and click <span className="text-slate-300">Save to registry</span> after a successful lookup.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">Tracked deposits</h2>
        <p className="text-sm text-slate-500">
          {entries.length} {entries.length === 1 ? "deposit" : "deposits"}
        </p>
      </div>
      <div className="space-y-2">
        {entries.map((entry) => (
          <DepositRow
            key={entry.id}
            entry={entry}
            client={getClient(entry.network)}
            onSelect={onSelect}
          />
        ))}
      </div>
    </section>
  );
}
