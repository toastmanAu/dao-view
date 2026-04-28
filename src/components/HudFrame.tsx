import type { ReactNode } from "react";
import type { StyleMode } from "../lib/style/mode";

interface Props {
  mode: StyleMode;
  children: ReactNode;
  /** Optional extra class names for the inner content wrapper. */
  innerClassName?: string;
}

/**
 * Wraps content with a HUD frame background image when a HUD style mode is
 * active. The frame is rendered as a CSS background sized to fill the
 * wrapper; padding pushes content into the frame's interior safe area.
 *
 * The clean and detailed assets have different aspect ratios and interior
 * sizes, so each mode gets its own padding tuned to the frame.
 */
export function HudFrame({ mode, children, innerClassName }: Props) {
  if (mode === "default") {
    return (
      <div
        className={`rounded border border-slate-800 bg-slate-900/30 p-4 ${innerClassName ?? ""}`}
      >
        {children}
      </div>
    );
  }

  const frameSrc =
    mode === "clean"
      ? "/assets/hud/frame-clean-octagonal.png"
      : "/assets/hud/frame-detailed-cyan.png";

  // Different padding per frame because their interior safe areas differ.
  // Clean octagonal: small interior — pad just enough to dodge the bevel.
  // Detailed: larger interior with chrome edges — keep horizontal padding for the
  // top-chevron and bottom arrows, lighter vertical.
  const padding =
    mode === "clean"
      ? "px-10 py-8 sm:px-14 sm:py-10"
      : "px-20 py-10 sm:px-28 sm:py-14";

  return (
    <div
      className="relative isolate"
      style={{
        backgroundImage: `url(${frameSrc})`,
        backgroundSize: "100% 100%",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div className={`${padding} ${innerClassName ?? ""}`}>{children}</div>
    </div>
  );
}
