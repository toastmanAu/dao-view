import { describe, it, expect, beforeEach } from "vitest";
import { createLocalSettingsStore, createMemorySettingsStore } from "./storage";
import type { SettingsStore } from "./types";

function makeStorage(): Storage {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
}

function runSharedTests(name: string, make: () => SettingsStore) {
  describe(name, () => {
    let store: SettingsStore;

    beforeEach(() => {
      store = make();
    });

    it("starts with empty rpcUrls", () => {
      expect(store.get().rpcUrls).toEqual({});
    });

    it("setRpcUrl sets a custom endpoint for a network", () => {
      const next = store.setRpcUrl("mainnet", "https://my.rpc/");
      expect(next.rpcUrls.mainnet).toBe("https://my.rpc/");
      expect(store.get().rpcUrls.mainnet).toBe("https://my.rpc/");
    });

    it("setRpcUrl with undefined clears a custom endpoint", () => {
      store.setRpcUrl("mainnet", "https://my.rpc/");
      const next = store.setRpcUrl("mainnet", undefined);
      expect(next.rpcUrls.mainnet).toBeUndefined();
    });

    it("setRpcUrl with empty string clears a custom endpoint", () => {
      store.setRpcUrl("mainnet", "https://my.rpc/");
      const next = store.setRpcUrl("mainnet", "");
      expect(next.rpcUrls.mainnet).toBeUndefined();
    });

    it("setRpcUrl trims whitespace", () => {
      const next = store.setRpcUrl("mainnet", "  https://my.rpc/  ");
      expect(next.rpcUrls.mainnet).toBe("https://my.rpc/");
    });

    it("per-network URLs are independent", () => {
      store.setRpcUrl("mainnet", "https://m.rpc/");
      store.setRpcUrl("testnet", "https://t.rpc/");
      expect(store.get().rpcUrls).toEqual({
        mainnet: "https://m.rpc/",
        testnet: "https://t.rpc/",
      });
      store.setRpcUrl("mainnet", undefined);
      expect(store.get().rpcUrls).toEqual({ testnet: "https://t.rpc/" });
    });

    it("set merges patches", () => {
      store.setRpcUrl("mainnet", "https://m.rpc/");
      store.set({ rpcUrls: { testnet: "https://t.rpc/" } });
      expect(store.get().rpcUrls).toEqual({
        mainnet: "https://m.rpc/",
        testnet: "https://t.rpc/",
      });
    });

    it("clear resets to empty", () => {
      store.setRpcUrl("mainnet", "https://m.rpc/");
      store.clear();
      expect(store.get().rpcUrls).toEqual({});
    });
  });
}

runSharedTests("createMemorySettingsStore", () => createMemorySettingsStore());
runSharedTests("createLocalSettingsStore", () => createLocalSettingsStore(makeStorage()));

describe("createLocalSettingsStore — persistence", () => {
  it("survives reconstruction", () => {
    const storage = makeStorage();
    const first = createLocalSettingsStore(storage);
    first.setRpcUrl("mainnet", "https://my.rpc/");
    const second = createLocalSettingsStore(storage);
    expect(second.get().rpcUrls.mainnet).toBe("https://my.rpc/");
  });

  it("recovers from corrupt storage", () => {
    const storage = makeStorage();
    storage.setItem("daoview:settings:v1", "not-json");
    const store = createLocalSettingsStore(storage);
    expect(store.get().rpcUrls).toEqual({});
  });

  it("scopes to a custom key", () => {
    const storage = makeStorage();
    const store = createLocalSettingsStore(storage, "custom:key");
    store.setRpcUrl("mainnet", "https://x/");
    expect(storage.getItem("custom:key")).not.toBeNull();
    expect(storage.getItem("daoview:settings:v1")).toBeNull();
  });
});
