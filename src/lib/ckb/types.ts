import type { Network } from "./network";

/** A minimal DAO-relevant projection of a CKB block header. */
export interface DaoHeaderSnapshot {
  blockHash: string;
  blockNumber: bigint;
  epochNumber: bigint;
  timestamp: number;
  /** AR from the header's dao field. */
  ar: bigint;
  /** U from the header's dao field — network-wide occupied capacity at this block. */
  occupiedCapacity: bigint;
}

export interface ScriptShape {
  codeHash: string;
  hashType: string;
  args: string;
}

export interface CellOutput {
  capacity: bigint;
  lock: ScriptShape;
  type: ScriptShape | null;
}

/** A cell returned from on-chain indexer search, keyed by its outpoint. */
export interface DiscoveredCell {
  txHash: string;
  outputIndex: number;
  output: CellOutput;
  outputData: string;
}

export type DaoCellStatus =
  | { kind: "deposited" }
  | { kind: "phase-1-withdraw"; depositBlockNumber: bigint };

export interface DaoDepositInfo {
  network: Network;
  txHash: string;
  outputIndex: number;
  totalCapacity: bigint;
  /**
   * Occupied capacity of the cell itself — the minimum capacity required to
   * hold the cell's lock + type + data. Distinct from network-wide occupied.
   */
  occupiedCapacity: bigint;
  status: DaoCellStatus;
  depositHeader: DaoHeaderSnapshot;
  /** Only set for phase-1 cells: the header at which phase-1 was initiated. */
  withdrawHeader?: DaoHeaderSnapshot;
  tipHeader: DaoHeaderSnapshot;
}

/**
 * Narrow client surface that lookup depends on. Production uses CCC via an
 * adapter; tests pass mocks. Keeps the lookup orchestration pure.
 */
export interface ClientFacade {
  getTransactionWithHeader(
    txHash: string,
  ): Promise<{ outputs: CellOutput[]; outputsData: string[]; header?: DaoHeaderSnapshot } | undefined>;
  getHeaderByNumber(blockNumber: bigint): Promise<DaoHeaderSnapshot | undefined>;
  getTipHeader(): Promise<DaoHeaderSnapshot>;
  /**
   * Stream DAO cells under the given lock script. Filters by DAO type at the
   * indexer so we don't pull every cell the user owns.
   */
  findDaoCellsByLock(lock: ScriptShape): AsyncIterable<DiscoveredCell>;
}
