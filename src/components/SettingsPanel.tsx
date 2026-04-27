import { useState } from "react";
import { NETWORKS, type Network } from "../lib/ckb/network";
import { useSettings } from "../lib/settings/context";
import { GearIcon } from "./icons";

export function SettingsPanel() {
  const { settings, setRpcUrl, clear } = useSettings();

  return (
    <details className="rounded border border-slate-800 bg-slate-900/30">
      <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-slate-300">
        <GearIcon size={14} />
        Settings
      </summary>
      <div className="space-y-4 border-t border-slate-800 px-4 py-4">
        <div>
          <h3 className="mb-1 text-sm font-medium">Custom RPC endpoints</h3>
          <p className="text-xs text-slate-500">
            Leave blank to use the public default. Changes apply to the next lookup.
          </p>
        </div>
        {(["mainnet", "testnet"] as const).map((n) => (
          <RpcRow
            key={n}
            network={n}
            value={settings.rpcUrls[n] ?? ""}
            defaultUrl={NETWORKS[n].publicRpcUrl}
            onCommit={(url) => setRpcUrl(n, url)}
          />
        ))}
        <div className="flex justify-end pt-2">
          <button
            onClick={() => {
              if (confirm("Reset all settings to defaults?")) clear();
            }}
            className="rounded border border-slate-700 px-3 py-1 text-xs text-slate-400 hover:text-slate-200"
          >
            Reset to defaults
          </button>
        </div>
      </div>
    </details>
  );
}

interface RpcRowProps {
  network: Network;
  value: string;
  defaultUrl: string;
  onCommit: (url: string | undefined) => void;
}

function RpcRow({ network, value, defaultUrl, onCommit }: RpcRowProps) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);

  const commit = (next: string) => {
    const trimmed = next.trim();
    if (trimmed === "") {
      setError(null);
      onCommit(undefined);
      return;
    }
    if (!isValidUrl(trimmed)) {
      setError("must be a valid http(s) URL");
      return;
    }
    setError(null);
    onCommit(trimmed);
  };

  const dirty = draft.trim() !== value.trim();

  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm text-slate-300 capitalize">{network}</span>
        {value && (
          <span className="text-xs text-emerald-400">custom</span>
        )}
      </div>
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commit(draft)}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") {
              setDraft(value);
              setError(null);
            }
          }}
          placeholder={defaultUrl}
          className="flex-1 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs focus:border-slate-500 focus:outline-none"
        />
        {dirty && (
          <button
            type="button"
            onClick={() => commit(draft)}
            className="rounded border border-slate-700 px-2 text-xs hover:bg-slate-800"
          >
            Save
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
    </label>
  );
}

function isValidUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}
