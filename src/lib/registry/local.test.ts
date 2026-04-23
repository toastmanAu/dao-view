import { describe, it, expect, beforeEach } from "vitest";
import { createLocalRegistry } from "./local";
import { entryId, type Registry } from "./types";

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

describe("createLocalRegistry", () => {
  let storage: Storage;
  let registry: Registry;

  beforeEach(() => {
    storage = makeStorage();
    registry = createLocalRegistry(storage, "test");
  });

  it("starts empty", () => {
    expect(registry.list()).toEqual([]);
  });

  it("adds a deposit and returns it with id + addedAt", () => {
    const entry = registry.add({
      txHash: "0xABCDEF",
      outputIndex: 0,
      network: "mainnet",
    });
    expect(entry.id).toBe(entryId("mainnet", "0xABCDEF", 0));
    expect(entry.txHash).toBe("0xabcdef");
    expect(entry.addedAt).toBeGreaterThan(0);
    expect(registry.list()).toHaveLength(1);
  });

  it("gets an entry by id", () => {
    const entry = registry.add({ txHash: "0xaa", outputIndex: 2, network: "mainnet" });
    expect(registry.get(entry.id)).toEqual(entry);
    expect(registry.get("unknown")).toBeNull();
  });

  it("rejects duplicate outpoint on same network", () => {
    registry.add({ txHash: "0xaa", outputIndex: 0, network: "mainnet" });
    expect(() =>
      registry.add({ txHash: "0xaa", outputIndex: 0, network: "mainnet" }),
    ).toThrow(/already tracked/);
  });

  it("allows same outpoint across different networks", () => {
    registry.add({ txHash: "0xaa", outputIndex: 0, network: "mainnet" });
    registry.add({ txHash: "0xaa", outputIndex: 0, network: "testnet" });
    expect(registry.list()).toHaveLength(2);
  });

  it("removes by id", () => {
    const e = registry.add({ txHash: "0xaa", outputIndex: 0, network: "mainnet" });
    registry.remove(e.id);
    expect(registry.list()).toEqual([]);
  });

  it("remove on unknown id is a no-op", () => {
    registry.add({ txHash: "0xaa", outputIndex: 0, network: "mainnet" });
    registry.remove("nonexistent");
    expect(registry.list()).toHaveLength(1);
  });

  it("updates label and notes", () => {
    const e = registry.add({ txHash: "0xaa", outputIndex: 0, network: "mainnet" });
    const updated = registry.update(e.id, { label: "main vault", notes: "emergency fund" });
    expect(updated?.label).toBe("main vault");
    expect(updated?.notes).toBe("emergency fund");
    expect(registry.get(e.id)?.label).toBe("main vault");
  });

  it("update on unknown id returns null", () => {
    expect(registry.update("nope", { label: "x" })).toBeNull();
  });

  it("persists across new registry instances on same storage", () => {
    registry.add({ txHash: "0xaa", outputIndex: 0, network: "mainnet" });
    const fresh = createLocalRegistry(storage, "test");
    expect(fresh.list()).toHaveLength(1);
  });

  it("clear empties storage", () => {
    registry.add({ txHash: "0xaa", outputIndex: 0, network: "mainnet" });
    registry.clear();
    expect(registry.list()).toEqual([]);
  });

  it("rejects empty txHash", () => {
    expect(() =>
      registry.add({ txHash: "", outputIndex: 0, network: "mainnet" }),
    ).toThrow();
    expect(() =>
      registry.add({ txHash: "   ", outputIndex: 0, network: "mainnet" }),
    ).toThrow();
  });

  it("rejects negative outputIndex", () => {
    expect(() =>
      registry.add({ txHash: "0xaa", outputIndex: -1, network: "mainnet" }),
    ).toThrow();
  });

  it("recovers from corrupt storage by returning empty list", () => {
    storage.setItem("test", "{not json");
    expect(registry.list()).toEqual([]);
  });

  it("recovers from non-array JSON payloads", () => {
    storage.setItem("test", '{"foo":"bar"}');
    expect(registry.list()).toEqual([]);
  });
});
