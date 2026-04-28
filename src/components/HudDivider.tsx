import type { StyleMode } from "../lib/style/mode";

interface Props {
  mode: StyleMode;
}

/**
 * Section divider between top-level dashboard sections. Renders nothing in
 * default mode; in HUD modes, drops in a styled divider PNG.
 */
export function HudDivider({ mode }: Props) {
  if (mode === "default") return null;
  const src =
    mode === "clean"
      ? "/assets/hud/divider-clean.png"
      : "/assets/hud/divider-detailed.png";
  return (
    <div aria-hidden="true" className="my-2 flex justify-center">
      <img
        src={src}
        alt=""
        className="h-6 w-full max-w-2xl object-contain opacity-80 sm:h-8"
      />
    </div>
  );
}
