import { describe, it, expect, beforeEach } from "vitest";
import {
  createLocalStorageHeaderCache,
  createMemoryHeaderCache,
} from "./header-cache";
import type { DaoHeaderSnapshot } from "./types";

const sample: DaoHeaderSnapshot = {
  blockHash: "0xabc",
  blockNumber: 1_000_000n,
  epochNumber: 12_345n,
  timestamp: 1_700_000_000_000,
  ar: 12_000_000_000_000_000_000n,
  occupiedCapacity: 1_500_000_000_000_000_000n,
};

describe("createMemoryHeaderCache", () => {
  it("round-trips a snapshot", () => {
    const cache = createMemoryHeaderCache();
    cache.set("0xabc", sample);
    expect(cache.get("0xabc")).toEqual(sample);
  });

  it("returns null for unknown keys", () => {
    expect(createMemoryHeaderCache().get("0xdead")).toBeNull();
  });

  it("clear empties the cache", () => {
    const cache = createMemoryHeaderCache();
    cache.set("0x1", sample);
    cache.clear();
    expect(cache.get("0x1")).toBeNull();
  });
});

describe("createLocalStorageHeaderCache", () => {
  let storage: Storage;

  beforeEach(() => {
    const store = new Map<string, string>();
    storage = {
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
  });

  it("round-trips BigInt values through JSON", () => {
    const cache = createLocalStorageHeaderCache(storage);
    cache.set("0xabc", sample);
    expect(cache.get("0xabc")).toEqual(sample);
  });

  it("scopes keys to the prefix", () => {
    const cache = createLocalStorageHeaderCache(storage, "test:");
    cache.set("0xabc", sample);
    expect(storage.getItem("test:0xabc")).not.toBeNull();
    expect(storage.getItem("daoview:header:0xabc")).toBeNull();
  });

  it("clear only removes prefixed entries", () => {
    const cache = createLocalStorageHeaderCache(storage, "test:");
    storage.setItem("unrelated", "keep-me");
    cache.set("0xabc", sample);
    cache.clear();
    expect(storage.getItem("test:0xabc")).toBeNull();
    expect(storage.getItem("unrelated")).toBe("keep-me");
  });

  it("drops corrupt entries and returns null", () => {
    const cache = createLocalStorageHeaderCache(storage, "test:");
    storage.setItem("test:0xabc", "{not valid json");
    expect(cache.get("0xabc")).toBeNull();
    expect(storage.getItem("test:0xabc")).toBeNull();
  });
});
