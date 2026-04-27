import { useEffect, useState } from "react";
import type { ClientFacade, DaoDepositInfo } from "../lib/ckb/types";
import type { DepositEntry } from "../lib/registry/types";
import { lookupDeposit } from "../lib/dao/lookup";
import { computeDaoAccrual, shannonsToCkb } from "../lib/dao/math";
import { useRegistry } from "../lib/registry/context";
import { TrashIcon } from "./icons";

interface Props {
  entry: DepositEntry;
  client: ClientFacade;
  onSelect: (info: DaoDepositInfo) => void;
  /** Called when this row's chain lookup resolves successfully. */
  onLoaded?: (id: string, info: DaoDepositInfo) => void;
}

type LoadState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "loaded"; info: DaoDepositInfo };

export function DepositRow({ entry, client, onSelect, onLoaded }: Props) {
  const { update, remove } = useRegistry();
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [editingLabel, setEditingLabel] = useState(false);
  const [labelDraft, setLabelDraft] = useState(entry.label ?? "");

  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });
    lookupDeposit(client, entry.network, entry.txHash, entry.outputIndex)
      .then((info) => {
        if (cancelled) return;
        setState({ kind: "loaded", info });
        onLoaded?.(entry.id, info);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({ kind: "error", message: err instanceof Error ? err.message : String(err) });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client, entry.id, entry.network, entry.txHash, entry.outputIndex, onLoaded]);

  const commitLabel = () => {
    update(entry.id, { label: labelDraft.trim() || undefined });
    setEditingLabel(false);
  };

  return (
    <div className="grid grid-cols-[1fr_auto] gap-4 rounded border border-slate-800 bg-slate-900/50 p-3 text-sm">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          {editingLabel ? (
            <input
              autoFocus
              value={labelDraft}
              onChange={(e) => setLabelDraft(e.target.value)}
              onBlur={commitLabel}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitLabel();
                if (e.key === "Escape") {
                  setLabelDraft(entry.label ?? "");
                  setEditingLabel(false);
                }
              }}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-sm"
              placeholder="label this deposit…"
            />
          ) : (
            <button
              onClick={() => setEditingLabel(true)}
              className={`text-left font-medium ${entry.label ? "text-slate-100" : "text-slate-500 italic"}`}
            >
              {entry.label || "unlabeled"}
            </button>
          )}
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-xs uppercase text-slate-400">
            {entry.network}
          </span>
        </div>
        <div className="font-mono text-xs text-slate-500">
          {truncateMiddle(entry.txHash)}#{entry.outputIndex}
        </div>
        <RowBody state={state} />
      </div>
      <div className="flex flex-col items-end gap-1">
        {state.kind === "loaded" && (
          <button
            onClick={() => onSelect(state.info)}
            className="rounded border border-slate-700 px-3 py-1 text-xs hover:bg-slate-800"
          >
            Load →
          </button>
        )}
        <button
          onClick={() => {
            if (confirm(`Remove ${entry.label ?? "this deposit"} from registry?`)) {
              remove(entry.id);
            }
          }}
          className="flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-500 hover:text-rose-400"
        >
          <TrashIcon size={12} />
          Remove
        </button>
      </div>
    </div>
  );
}

function RowBody({ state }: { state: LoadState }) {
  if (state.kind === "loading") {
    return <div className="text-xs text-slate-500">Looking up on chain…</div>;
  }
  if (state.kind === "error") {
    return <div className="text-xs text-rose-400">{state.message}</div>;
  }
  const { info } = state;
  const referenceHeader =
    info.status.kind === "phase-1-withdraw" && info.withdrawHeader
      ? info.withdrawHeader
      : info.tipHeader;
  const accrual = computeDaoAccrual({
    totalCapacity: info.totalCapacity,
    occupiedCapacity: info.occupiedCapacity,
    depositAr: info.depositHeader.ar,
    targetAr: referenceHeader.ar,
  });
  const statusLabel =
    info.status.kind === "deposited" ? "Accruing" : `Phase-1 (frozen)`;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3 sm:gap-y-0">
      <div>
        <div className="text-slate-500">Status</div>
        <div>{statusLabel}</div>
      </div>
      <div>
        <div className="text-slate-500">Deposited</div>
        <div className="font-mono">{shannonsToCkb(info.totalCapacity)} CKB</div>
      </div>
      <div>
        <div className="text-slate-500">Accrued</div>
        <div className="font-mono text-emerald-400">+{shannonsToCkb(accrual.compensation)} CKB</div>
      </div>
    </div>
  );
}

function truncateMiddle(hex: string, edge = 8): string {
  if (hex.length <= edge * 2 + 3) return hex;
  return `${hex.slice(0, edge + 2)}…${hex.slice(-edge)}`;
}
