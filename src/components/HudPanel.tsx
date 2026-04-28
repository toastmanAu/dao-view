import type { ReactNode } from "react";
import type { StyleMode } from "../lib/style/mode";

interface Props {
  mode: StyleMode;
  children: ReactNode;
  className?: string;
}

/**
 * Section panel for non-hero sections (Lookup, Calculators, Settings).
 * Provides a consistent visual container across all top-level sections so
 * the HUD treatment doesn't feel like it's only on one element.
 *
 * In default mode, it's a transparent passthrough so existing layouts are
 * unchanged. In HUD modes, it adds a navy background, cyan-tinted border,
 * and small angular corner accents (CSS-drawn) to match the HUD aesthetic.
 */
export function HudPanel({ mode, children, className }: Props) {
  if (mode === "default") {
    return <div className={className}>{children}</div>;
  }

  // Cyan-tinted panel with clipped corners. The clip-path creates the
  // angled-corner HUD look without needing per-corner SVG assets.
  const styles =
    mode === "clean"
      ? "border-cyan-900/60 bg-[#0b1a2e]/80"
      : "border-cyan-700/50 bg-[#04212e]/80";

  return (
    <div
      className={`hud-panel relative rounded-sm border ${styles} p-5 sm:p-6 ${className ?? ""}`}
      style={{
        clipPath:
          "polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)",
      }}
    >
      {children}
    </div>
  );
}
