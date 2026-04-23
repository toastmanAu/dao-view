import { entryId, type DepositEntry, type Registry } from "./types";

export const DEFAULT_STORAGE_KEY = "daoview:registry:v1";

export function createLocalRegistry(
  storage: Storage,
  key: string = DEFAULT_STORAGE_KEY,
): Registry {
  const load = (): DepositEntry[] => {
    const raw = storage.getItem(key);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const save = (entries: DepositEntry[]): void => {
    storage.setItem(key, JSON.stringify(entries));
  };

  return {
    list: load,

    get(id) {
      return load().find((e) => e.id === id) ?? null;
    },

    add(input) {
      if (!input.txHash.trim()) throw new Error("txHash is required");
      if (input.outputIndex < 0) throw new Error("outputIndex cannot be negative");

      const entry: DepositEntry = {
        id: entryId(input.network, input.txHash, input.outputIndex),
        txHash: input.txHash.toLowerCase(),
        outputIndex: input.outputIndex,
        network: input.network,
        label: input.label,
        notes: input.notes,
        addedAt: Date.now(),
      };

      const existing = load();
      if (existing.some((e) => e.id === entry.id)) {
        throw new Error(`deposit already tracked: ${entry.id}`);
      }
      save([...existing, entry]);
      return entry;
    },

    remove(id) {
      const existing = load();
      const next = existing.filter((e) => e.id !== id);
      if (next.length !== existing.length) save(next);
    },

    update(id, patch) {
      let updated: DepositEntry | null = null;
      const next = load().map((e) => {
        if (e.id !== id) return e;
        updated = { ...e, ...patch };
        return updated;
      });
      if (updated) save(next);
      return updated;
    },

    clear() {
      storage.removeItem(key);
    },
  };
}
