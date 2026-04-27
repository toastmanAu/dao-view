import { describe, it, expect } from "vitest";
import { discoverDaoDeposits } from "./discover";
import { entryId } from "../registry/types";
import { NETWORKS } from "../ckb/network";
import type { CellOutput, ClientFacade, DiscoveredCell } from "../ckb/types";

const LOCK = {
  codeHash: "0x9bd7e06f3ecf4be0f2fcd2188b23f1b9fcc88e5d4b65a8637b17723bbda3cce8",
  hashType: "type" as const,
  args: "0x" + "ab".repeat(20),
};

const DAO_TYPE = {
  codeHash: NETWORKS.mainnet.daoTypeCodeHash,
  hashType: "type" as const,
  args: "0x",
};

const NON_DAO_TYPE = {
  codeHash: "0x" + "ff".repeat(32),
  hashType: "type" as const,
  args: "0x",
};

const makeOutput = (overrides: Partial<CellOutput> = {}): CellOutput => ({
  capacity: 100_000_000_000n,
  lock: LOCK,
  type: DAO_TYPE,
  ...overrides,
});

const makeCell = (overrides: Partial<DiscoveredCell> = {}): DiscoveredCell => ({
  txHash: "0x" + "11".repeat(32),
  outputIndex: 0,
  output: makeOutput(),
  outputData: "0x0000000000000000",
  ...overrides,
});

const makeFacade = (cells: DiscoveredCell[]): ClientFacade => ({
  getTransactionWithHeader: async () => undefined,
  getHeaderByNumber: async () => undefined,
  getTipHeader: async () => {
    throw new Error("not used in discover");
  },
  findDaoCellsByLock: async function* () {
    for (const c of cells) yield c;
  },
});

describe("discoverDaoDeposits", () => {
  it("returns empty array when no DAO cells found", async () => {
    const result = await discoverDaoDeposits(
      makeFacade([]),
      "mainnet",
      LOCK,
      new Set(),
    );
    expect(result).toEqual([]);
  });

  it("projects a deposited cell into a DiscoveredDeposit", async () => {
    const txHash = "0x" + "aa".repeat(32);
    const cell = makeCell({ txHash, outputIndex: 1 });
    const result = await discoverDaoDeposits(
      makeFacade([cell]),
      "mainnet",
      LOCK,
      new Set(),
    );
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      txHash,
      outputIndex: 1,
      totalCapacity: 100_000_000_000n,
      status: { kind: "deposited" },
      alreadyInRegistry: false,
    });
  });

  it("projects a phase-1 withdraw cell with deposit block number", async () => {
    // Little-endian u64 for block 1_000_000 = 0x40420f0000000000
    const cell = makeCell({ outputData: "0x40420f0000000000" });
    const result = await discoverDaoDeposits(
      makeFacade([cell]),
      "mainnet",
      LOCK,
      new Set(),
    );
    expect(result[0].status).toEqual({
      kind: "phase-1-withdraw",
      depositBlockNumber: 1_000_000n,
    });
  });

  it("flags cells already present in the registry", async () => {
    const txHash = "0x" + "bb".repeat(32);
    const cell = makeCell({ txHash, outputIndex: 2 });
    const existing = new Set([entryId("mainnet", txHash, 2)]);
    const result = await discoverDaoDeposits(
      makeFacade([cell]),
      "mainnet",
      LOCK,
      existing,
    );
    expect(result[0].alreadyInRegistry).toBe(true);
  });

  it("uses lowercased composite ID for registry lookup", async () => {
    const txHash = "0x" + "CC".repeat(32);
    const cell = makeCell({ txHash, outputIndex: 0 });
    // Registry stores lowercased — discover should match regardless of incoming case.
    const existing = new Set([entryId("mainnet", txHash.toLowerCase(), 0)]);
    const result = await discoverDaoDeposits(
      makeFacade([cell]),
      "mainnet",
      LOCK,
      existing,
    );
    expect(result[0].alreadyInRegistry).toBe(true);
  });

  it("skips cells whose type script is not the DAO code hash", async () => {
    const cell = makeCell({
      output: makeOutput({ type: NON_DAO_TYPE }),
    });
    const result = await discoverDaoDeposits(
      makeFacade([cell]),
      "mainnet",
      LOCK,
      new Set(),
    );
    expect(result).toEqual([]);
  });

  it("skips cells with no type script (defensive — chain filter should already exclude)", async () => {
    const cell = makeCell({ output: makeOutput({ type: null }) });
    const result = await discoverDaoDeposits(
      makeFacade([cell]),
      "mainnet",
      LOCK,
      new Set(),
    );
    expect(result).toEqual([]);
  });

  it("skips cells with malformed dao data instead of throwing", async () => {
    const cell = makeCell({ outputData: "0xdeadbeef" }); // 4 bytes, not 8
    const result = await discoverDaoDeposits(
      makeFacade([cell]),
      "mainnet",
      LOCK,
      new Set(),
    );
    expect(result).toEqual([]);
  });

  it("returns multiple deposits in iteration order", async () => {
    const a = makeCell({ txHash: "0x" + "11".repeat(32), outputIndex: 0 });
    const b = makeCell({
      txHash: "0x" + "22".repeat(32),
      outputIndex: 0,
      outputData: "0x40420f0000000000",
    });
    const result = await discoverDaoDeposits(
      makeFacade([a, b]),
      "mainnet",
      LOCK,
      new Set(),
    );
    expect(result.map((d) => d.txHash)).toEqual([a.txHash, b.txHash]);
    expect(result[0].status.kind).toBe("deposited");
    expect(result[1].status.kind).toBe("phase-1-withdraw");
  });
});
