export type StyleMode = "default" | "clean" | "detailed";

const MODES: ReadonlySet<StyleMode> = new Set(["default", "clean", "detailed"]);

export function readStyleMode(): StyleMode {
  if (typeof window === "undefined") return "default";
  const param = new URLSearchParams(window.location.search).get("style");
  if (param && MODES.has(param as StyleMode)) return param as StyleMode;
  return "default";
}

export function setStyleMode(next: StyleMode): void {
  const url = new URL(window.location.href);
  if (next === "default") {
    url.searchParams.delete("style");
  } else {
    url.searchParams.set("style", next);
  }
  window.history.replaceState({}, "", url.toString());
  // Force re-render of subscribed components by dispatching a custom event
  window.dispatchEvent(new CustomEvent("dao-view:style-mode", { detail: next }));
}
