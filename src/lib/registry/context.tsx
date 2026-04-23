import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { DepositEntry, NewDepositInput, Registry } from "./types";

type LabelNotesPatch = Partial<Pick<NewDepositInput, "label" | "notes">>;

interface RegistryContextValue {
  entries: DepositEntry[];
  add: (entry: NewDepositInput) => DepositEntry;
  update: (id: string, patch: LabelNotesPatch) => void;
  remove: (id: string) => void;
}

const RegistryContext = createContext<RegistryContextValue | null>(null);

export function RegistryProvider({
  children,
  registry,
}: {
  children: ReactNode;
  registry: Registry;
}) {
  const [entries, setEntries] = useState<DepositEntry[]>(() => registry.list());

  const add = useCallback(
    (entry: NewDepositInput) => {
      const added = registry.add(entry);
      setEntries(registry.list());
      return added;
    },
    [registry],
  );

  const update = useCallback(
    (id: string, patch: LabelNotesPatch) => {
      registry.update(id, patch);
      setEntries(registry.list());
    },
    [registry],
  );

  const remove = useCallback(
    (id: string) => {
      registry.remove(id);
      setEntries(registry.list());
    },
    [registry],
  );

  return (
    <RegistryContext.Provider value={{ entries, add, update, remove }}>
      {children}
    </RegistryContext.Provider>
  );
}

export function useRegistry(): RegistryContextValue {
  const ctx = useContext(RegistryContext);
  if (!ctx) throw new Error("useRegistry must be used within RegistryProvider");
  return ctx;
}
