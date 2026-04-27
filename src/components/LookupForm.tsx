import { useState } from "react";
import type { ClientFacade, DaoDepositInfo } from "../lib/ckb/types";
import type { Network } from "../lib/ckb/network";
import { lookupDeposit } from "../lib/dao/lookup";
import { shannonsToCkb } from "../lib/dao/math";
import { useRegistry } from "../lib/registry/context";
import { entryId } from "../lib/registry/types";
import { SearchIcon, SaveIcon } from "./icons";

interface Props {
  client: ClientFacade;
  network: Network;
  onResult: (info: DaoDepositInfo | null) => void;
}

export function LookupForm({ client, network, onResult }: Props) {
  const [txHash, setTxHash] = useState("");
  const [outputIndex, setOutputIndex] = useState("0");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<DaoDepositInfo | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const idx = Number.parseInt(outputIndex, 10);
      if (!Number.isInteger(idx) || idx < 0) {
        throw new Error("output index must be a non-negative integer");
      }
      const info = await lookupDeposit(client, network, txHash.trim(), idx);
      setLastResult(info);
      onResult(info);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      setLastResult(null);
      onResult(null);
    } finally {
      setLoading(false);
    }
  };

  const clear = () => {
    setTxHash("");
    setOutputIndex("0");
    setError(null);
    setLastResult(null);
    onResult(null);
  };

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Lookup</h2>
        <p className="text-sm text-slate-400">
          Paste a DAO deposit outpoint — the downstream panels will auto-populate.
        </p>
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto]">
        <input
          value={txHash}
          onChange={(e) => setTxHash(e.target.value)}
          placeholder="0x… deposit transaction hash"
          className="rounded border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm focus:border-slate-500 focus:outline-none"
          required
        />
        <input
          value={outputIndex}
          onChange={(e) => setOutputIndex(e.target.value)}
          inputMode="numeric"
          placeholder="index"
          className="w-20 rounded border border-slate-700 bg-slate-900 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading || !txHash.trim()}
            className="flex items-center gap-1.5 rounded bg-emerald-600 px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            <SearchIcon size={14} />
            {loading ? "Looking up…" : "Lookup"}
          </button>
          {lastResult && (
            <button
              type="button"
              onClick={clear}
              className="rounded border border-slate-700 px-3 py-2 text-sm"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      {error && (
        <p className="rounded border border-rose-800 bg-rose-950 px-3 py-2 text-sm text-rose-300">{error}</p>
      )}

      {lastResult && <ResultSummary info={lastResult} />}
    </section>
  );
}

interface ResultSummaryProps {
  info: DaoDepositInfo;
}

function ResultSummary({ info }: ResultSummaryProps) {
  const { entries, add } = useRegistry();
  const alreadyTracked = entries.some(
    (e) => e.id === entryId(info.network, info.txHash, info.outputIndex),
  );

  const statusLabel =
    info.status.kind === "deposited"
      ? "Deposited (live, accruing)"
      : `Phase-1 withdraw (from deposit block ${info.status.depositBlockNumber})`;

  return (
    <div className="space-y-2">
      <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 rounded border border-emerald-800 bg-emerald-950/40 p-3 text-sm">
        <dt className="text-slate-400">Status</dt>
        <dd>{statusLabel}</dd>
        <dt className="text-slate-400">Total capacity</dt>
        <dd className="font-mono">{shannonsToCkb(info.totalCapacity)} CKB</dd>
        <dt className="text-slate-400">Occupied (cell)</dt>
        <dd className="font-mono">{shannonsToCkb(info.occupiedCapacity)} CKB</dd>
        <dt className="text-slate-400">Deposit epoch</dt>
        <dd className="font-mono">{info.depositHeader.epochNumber.toString()}</dd>
        <dt className="text-slate-400">Tip epoch</dt>
        <dd className="font-mono">{info.tipHeader.epochNumber.toString()}</dd>
      </dl>
      <button
        disabled={alreadyTracked}
        onClick={() =>
          add({
            network: info.network,
            txHash: info.txHash,
            outputIndex: info.outputIndex,
          })
        }
        className="flex items-center gap-1.5 rounded bg-slate-700 px-3 py-1.5 text-xs hover:bg-slate-600 disabled:cursor-default disabled:bg-slate-800 disabled:text-slate-500"
      >
        <SaveIcon size={14} />
        {alreadyTracked ? "Already in registry" : "Save to registry"}
      </button>
    </div>
  );
}
