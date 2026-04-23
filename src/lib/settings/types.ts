import type { Network } from "../ckb/network";

/**
 * User settings. Empty `rpcUrls[network]` means "use the public default
 * from NETWORKS[network].publicRpcUrl".
 */
export interface Settings {
  rpcUrls: Partial<Record<Network, string>>;
}

export interface SettingsStore {
  get(): Settings;
  set(patch: Partial<Settings>): Settings;
  setRpcUrl(network: Network, url: string | undefined): Settings;
  clear(): void;
}

export const EMPTY_SETTINGS: Settings = {
  rpcUrls: {},
};
