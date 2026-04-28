import { useEffect, useState } from "react";
import { readStyleMode, setStyleMode, type StyleMode } from "../lib/style/mode";

const OPTIONS: { value: StyleMode; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "clean", label: "HUD Clean" },
  { value: "detailed", label: "HUD Detailed" },
];

export function StyleSwitcher({
  onChange,
}: {
  onChange: (mode: StyleMode) => void;
}) {
  const [mode, setMode] = useState<StyleMode>(() => readStyleMode());

  useEffect(() => {
    onChange(mode);
  }, [mode, onChange]);

  const handle = (next: StyleMode) => {
    setMode(next);
    setStyleMode(next);
  };

  return (
    <div className="flex items-center gap-1 rounded border border-slate-700 p-0.5 text-[10px] uppercase tracking-wide">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => handle(opt.value)}
          className={`rounded px-2 py-0.5 ${
            mode === opt.value ? "bg-cyan-700/40 text-cyan-100" : "text-slate-400"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
