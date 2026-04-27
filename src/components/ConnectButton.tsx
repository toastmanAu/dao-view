import { useEffect, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { PadlockIcon } from "./icons";

function shortenAddress(addr: string): string {
  if (addr.length <= 18) return addr;
  return `${addr.slice(0, 10)}…${addr.slice(-6)}`;
}

export function ConnectButton() {
  const signer = ccc.useSigner();
  const { open, disconnect } = ccc.useCcc();

  if (signer) {
    return <ConnectedState signer={signer} onDisconnect={disconnect} />;
  }

  return (
    <button
      type="button"
      onClick={open}
      className="flex items-center gap-1.5 rounded border border-emerald-700 bg-emerald-700/20 px-3 py-1 text-xs text-emerald-200 hover:bg-emerald-700/40"
    >
      <PadlockIcon size={14} />
      Connect JoyID
    </button>
  );
}

interface ConnectedStateProps {
  signer: ccc.Signer;
  onDisconnect: () => unknown;
}

function ConnectedState({ signer, onDisconnect }: ConnectedStateProps) {
  const [address, setAddress] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    signer
      .getRecommendedAddress()
      .then((a) => {
        if (!cancelled) setAddress(a);
      })
      .catch(() => {
        if (!cancelled) setAddress(null);
      });
    return () => {
      cancelled = true;
    };
  }, [signer]);

  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="text-slate-400">
        <span className="hidden sm:inline">Connected: </span>
        <span className="font-mono text-slate-200" title={address ?? undefined}>
          {address ? shortenAddress(address) : "…"}
        </span>
      </span>
      <button
        type="button"
        onClick={onDisconnect}
        className="rounded border border-slate-700 px-3 py-1 text-slate-300 hover:bg-slate-800"
      >
        Disconnect
      </button>
    </div>
  );
}
