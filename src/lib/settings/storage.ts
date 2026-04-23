import type { Network } from "../ckb/network";
import { EMPTY_SETTINGS, type Settings, type SettingsStore } from "./types";

const DEFAULT_KEY = "daoview:settings:v1";

function normalizeUrl(url: string | undefined): string | undefined {
  if (url === undefined) return undefined;
  const trimmed = url.trim();
  return trimmed === "" ? undefined : trimmed;
}

function mergeRpcUrls(
  current: Settings["rpcUrls"],
  patch: Settings["rpcUrls"] | undefined,
): Settings["rpcUrls"] {
  if (!patch) return current;
  const next: Settings["rpcUrls"] = { ...current };
  for (const key of Object.keys(patch) as Network[]) {
    const value = normalizeUrl(patch[key]);
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  return next;
}

export function createMemorySettingsStore(): SettingsStore {
  let state: Settings = { rpcUrls: { ...EMPTY_SETTINGS.rpcUrls } };
  return {
    get: () => ({ rpcUrls: { ...state.rpcUrls } }),
    set(patch) {
      state = { rpcUrls: mergeRpcUrls(state.rpcUrls, patch.rpcUrls) };
      return { rpcUrls: { ...state.rpcUrls } };
    },
    setRpcUrl(network, url) {
      state = { rpcUrls: mergeRpcUrls(state.rpcUrls, { [network]: url }) };
      return { rpcUrls: { ...state.rpcUrls } };
    },
    clear() {
      state = { rpcUrls: {} };
    },
  };
}

export function createLocalSettingsStore(
  storage: Storage,
  key: string = DEFAULT_KEY,
): SettingsStore {
  const load = (): Settings => {
    const raw = storage.getItem(key);
    if (!raw) return { rpcUrls: {} };
    try {
      const parsed = JSON.parse(raw) as Settings;
      if (!parsed || typeof parsed !== "object" || typeof parsed.rpcUrls !== "object") {
        return { rpcUrls: {} };
      }
      return { rpcUrls: { ...parsed.rpcUrls } };
    } catch {
      return { rpcUrls: {} };
    }
  };

  const save = (next: Settings): void => {
    storage.setItem(key, JSON.stringify(next));
  };

  return {
    get: load,
    set(patch) {
      const current = load();
      const next: Settings = { rpcUrls: mergeRpcUrls(current.rpcUrls, patch.rpcUrls) };
      save(next);
      return next;
    },
    setRpcUrl(network, url) {
      const current = load();
      const next: Settings = {
        rpcUrls: mergeRpcUrls(current.rpcUrls, { [network]: url }),
      };
      save(next);
      return next;
    },
    clear() {
      storage.removeItem(key);
    },
  };
}
