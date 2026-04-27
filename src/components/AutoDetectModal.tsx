import { useEffect, useMemo, useState } from "react";
import type { ClientFacade, ScriptShape } from "../lib/ckb/types";
import type { Network } from "../lib/ckb/network";
import { discoverDaoDeposits, type DiscoveredDeposit } from "../lib/dao/discover";
import { useRegistry } from "../lib/registry/context";
import { entryId } from "../lib/registry/types";

interface Props {
  client: ClientFacade;
  network: Network;
  lock: ScriptShape;
  onClose: () => void;
}

type LoadState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; deposits: DiscoveredDeposit[] };

export function AutoDetectModal({ client, network, lock, onClose }: Props) {
  const { entries, add } = useRegistry();
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const existingIds = useMemo(
    () => new Set(entries.map((e) => e.id)),
    [entries],
  );

  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });
    discoverDaoDeposits(client, network, lock, existingIds)
      .then((deposits) => {
        if (cancelled) return;
        setState({ kind: "ready", deposits });
        // Pre-select everything not already tracked.
        setSelected(
          new Set(
            deposits
              .filter((d) => !d.alreadyInRegistry)
              .map((d) => entryId(network, d.txHash, d.outputIndex)),
          ),
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setState({
          kind: "error",
          message: err instanceof Error ? err.message : String(err),
        });
      });
    return () => {
      cancelled = true;
    };
    // existingIds intentionally excluded — re-running discovery on every
    // import would be jarring; we compute alreadyInRegistry once at open time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, network, lock]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleImport = () => {
    if (state.kind !== "ready") return;
    for (const d of state.deposits) {
      const id = entryId(network, d.txHash, d.outputIndex);
      if (!selected.has(id) || d.alreadyInRegistry) continue;
      try {
        add({ txHash: d.txHash, outputIndex: d.outputIndex, network });
      } catch {
        // duplicate races between discovery and import — silent skip
      }
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-2xl rounded-lg border border-slate-700 bg-slate-900 shadow-xl">
        <header className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
          <h3 className="text-sm font-semibold">
            Auto-detect deposits on {network}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-xs text-slate-400 hover:bg-slate-800"
          >
            Close
          </button>
        </header>

        <div className="max-h-[60vh] overflow-y-auto px-5 py-4">
          {state.kind === "loading" && (
            <p className="py-6 text-center text-sm text-slate-400">
              Searching for DAO cells under your lock…
            </p>
          )}

          {state.kind === "error" && (
            <p className="rounded border border-rose-900 bg-rose-950/50 p-3 text-sm text-rose-200">
              Failed to search: {state.message}
            </p>
          )}

          {state.kind === "ready" && state.deposits.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-400">
              No DAO deposits found under your connected lock on {network}.
            </p>
          )}

          {state.kind === "ready" && state.deposits.length > 0 && (
            <ul className="space-y-2">
              {state.deposits.map((d) => {
                const id = entryId(network, d.txHash, d.outputIndex);
                const isSelected = selected.has(id);
                return (
                  <li
                    key={id}
                    className={`flex items-start gap-3 rounded border p-3 ${
                      d.alreadyInRegistry
                        ? "border-slate-800 bg-slate-900/50 opacity-60"
                        : "border-slate-700 bg-slate-900"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={isSelected && !d.alreadyInRegistry}
                      disabled={d.alreadyInRegistry}
                      onChange={() => toggle(id)}
                    />
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-slate-300">
                          {shortenHash(d.txHash)}:{d.outputIndex}
                        </span>
                        {d.alreadyInRegistry && (
                          <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-300">
                            Tracked
                          </span>
                        )}
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wide ${
                            d.status.kind === "deposited"
                              ? "bg-emerald-900/60 text-emerald-200"
                              : "bg-amber-900/60 text-amber-200"
                          }`}
                        >
                          {d.status.kind === "deposited"
                            ? "Deposit"
                            : "Phase 1"}
                        </span>
                      </div>
                      <div className="mt-1 text-slate-400">
                        {formatCkb(d.totalCapacity)} CKB
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-slate-800 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={
              state.kind !== "ready" ||
              countSelected(state.deposits, selected, network) === 0
            }
            className="rounded border border-emerald-700 bg-emerald-700/30 px-3 py-1 text-xs text-emerald-100 hover:bg-emerald-700/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Import{" "}
            {state.kind === "ready"
              ? countSelected(state.deposits, selected, network)
              : 0}
          </button>
        </footer>
      </div>
    </div>
  );
}

function countSelected(
  deposits: readonly DiscoveredDeposit[],
  selected: ReadonlySet<string>,
  network: Network,
): number {
  let n = 0;
  for (const d of deposits) {
    if (d.alreadyInRegistry) continue;
    if (selected.has(entryId(network, d.txHash, d.outputIndex))) n++;
  }
  return n;
}

function shortenHash(hash: string): string {
  return hash.length > 18 ? `${hash.slice(0, 10)}…${hash.slice(-6)}` : hash;
}

function formatCkb(shannons: bigint): string {
  const ckb = Number(shannons) / 1e8;
  return ckb.toLocaleString(undefined, { maximumFractionDigits: 4 });
}
