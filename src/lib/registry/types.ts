import type { Network } from "../ckb/network";

export interface DepositEntry {
  /** Composite ID: `${network}:${txHash}:${outputIndex}`. */
  id: string;
  txHash: string;
  outputIndex: number;
  network: Network;
  label?: string;
  notes?: string;
  /** Unix epoch ms when this entry was added to the registry. */
  addedAt: number;
}

export interface NewDepositInput {
  txHash: string;
  outputIndex: number;
  network: Network;
  label?: string;
  notes?: string;
}

export interface Registry {
  list(): DepositEntry[];
  get(id: string): DepositEntry | null;
  add(input: NewDepositInput): DepositEntry;
  remove(id: string): void;
  update(id: string, patch: Partial<Omit<NewDepositInput, "txHash" | "outputIndex" | "network">>): DepositEntry | null;
  clear(): void;
}

export function entryId(network: Network, txHash: string, outputIndex: number): string {
  return `${network}:${txHash.toLowerCase()}:${outputIndex}`;
}
