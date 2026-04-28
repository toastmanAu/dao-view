import { useCallback, useEffect, useMemo, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import type { ClientFacade, DaoDepositInfo, ScriptShape } from "../lib/ckb/types";
import type { Network } from "../lib/ckb/network";
import { useRegistry } from "../lib/registry/context";
import { summarizePortfolio } from "../lib/dao/portfolio";
import { DepositRow } from "./DepositRow";
import { AutoDetectModal } from "./AutoDetectModal";
import { PortfolioSummary } from "./PortfolioSummary";
import { HudFrame } from "./HudFrame";
import { RadarIcon } from "./icons";
import type { StyleMode } from "../lib/style/mode";

interface Props {
  network: Network;
  styleMode: StyleMode;
  getClient: (network: Network) => ClientFacade;
  onSelect: (info: DaoDepositInfo) => void;
}

export function Dashboard({ network, styleMode, getClient, onSelect }: Props) {
  const { entries } = useRegistry();
  const lock = useConnectedLock();
  const [detectOpen, setDetectOpen] = useState(false);
  const [infoMap, setInfoMap] = useState<Map<string, DaoDepositInfo>>(new Map());

  const handleRowLoaded = useCallback((id: string, info: DaoDepositInfo) => {
    setInfoMap((prev) => {
      const next = new Map(prev);
      next.set(id, info);
      return next;
    });
  }, []);

  // Derive summary from only the entries currently in the registry — drops
  // stale info for entries that have since been removed.
  const summary = useMemo(() => {
    const liveInfos: DaoDepositInfo[] = [];
    for (const e of entries) {
      const info = infoMap.get(e.id);
      if (info) liveInfos.push(info);
    }
    return summarizePortfolio(liveInfos);
  }, [entries, infoMap]);

  const detectButton = lock ? (
    <button
      type="button"
      onClick={() => setDetectOpen(true)}
      className="flex items-center gap-1.5 rounded border border-emerald-700 bg-emerald-700/20 px-3 py-1 text-xs text-emerald-200 hover:bg-emerald-700/40"
    >
      <RadarIcon size={14} />
      Detect on {network}
    </button>
  ) : null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Tracked deposits</h2>
        {detectButton}
      </div>

      {entries.length === 0 ? (
        <p className="rounded border border-dashed border-slate-800 p-6 text-center text-sm text-slate-500">
          {lock
            ? "No deposits tracked yet. Click Detect to find deposits under your connected lock, or use the lookup below."
            : "No deposits tracked yet. Use the lookup below and click Save to registry, or connect JoyID to auto-detect."}
        </p>
      ) : (
        <>
          <HudFrame mode={styleMode}>
            <PortfolioSummary summary={summary} totalEntries={entries.length} />
          </HudFrame>
          <div className="space-y-2">
            {entries.map((entry) => (
              <DepositRow
                key={entry.id}
                entry={entry}
                client={getClient(entry.network)}
                onSelect={onSelect}
                onLoaded={handleRowLoaded}
              />
            ))}
          </div>
        </>
      )}

      {detectOpen && lock && (
        <AutoDetectModal
          client={getClient(network)}
          network={network}
          lock={lock}
          onClose={() => setDetectOpen(false)}
        />
      )}
    </section>
  );
}

/**
 * Resolve the connected signer's primary lock script. Returns null when no
 * signer is connected. Re-resolves when the signer reference changes (e.g.
 * connect/disconnect or network switch).
 */
function useConnectedLock(): ScriptShape | null {
  const signer = ccc.useSigner();
  const [lock, setLock] = useState<ScriptShape | null>(null);

  useEffect(() => {
    if (!signer) {
      setLock(null);
      return;
    }
    let cancelled = false;
    signer
      .getRecommendedAddressObj()
      .then((addr) => {
        if (cancelled) return;
        setLock({
          codeHash: addr.script.codeHash,
          hashType: addr.script.hashType,
          args: addr.script.args,
        });
      })
      .catch(() => {
        if (!cancelled) setLock(null);
      });
    return () => {
      cancelled = true;
    };
  }, [signer]);

  return lock;
}
