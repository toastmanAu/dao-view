import type { DaoHeaderSnapshot } from "./types";

export interface HeaderCache {
  get(blockHash: string): DaoHeaderSnapshot | null;
  set(blockHash: string, header: DaoHeaderSnapshot): void;
  clear(): void;
}

/**
 * localStorage-backed header cache. Headers are immutable — entries never expire.
 * BigInts are serialized as strings to survive JSON round-trips.
 */
export function createLocalStorageHeaderCache(
  storage: Storage,
  prefix = "daoview:header:",
): HeaderCache {
  return {
    get(blockHash) {
      const raw = storage.getItem(prefix + blockHash);
      if (!raw) return null;
      try {
        return deserialize(raw);
      } catch {
        storage.removeItem(prefix + blockHash);
        return null;
      }
    },
    set(blockHash, header) {
      storage.setItem(prefix + blockHash, serialize(header));
    },
    clear() {
      const keys: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key && key.startsWith(prefix)) keys.push(key);
      }
      keys.forEach((k) => storage.removeItem(k));
    },
  };
}

export function createMemoryHeaderCache(): HeaderCache {
  const store = new Map<string, DaoHeaderSnapshot>();
  return {
    get: (h) => store.get(h) ?? null,
    set: (h, v) => {
      store.set(h, v);
    },
    clear: () => store.clear(),
  };
}

function serialize(h: DaoHeaderSnapshot): string {
  return JSON.stringify({
    blockHash: h.blockHash,
    blockNumber: h.blockNumber.toString(),
    epochNumber: h.epochNumber.toString(),
    timestamp: h.timestamp,
    ar: h.ar.toString(),
    occupiedCapacity: h.occupiedCapacity.toString(),
  });
}

function deserialize(raw: string): DaoHeaderSnapshot {
  const p = JSON.parse(raw);
  return {
    blockHash: p.blockHash,
    blockNumber: BigInt(p.blockNumber),
    epochNumber: BigInt(p.epochNumber),
    timestamp: p.timestamp,
    ar: BigInt(p.ar),
    occupiedCapacity: BigInt(p.occupiedCapacity),
  };
}
