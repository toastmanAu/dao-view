import { describe, it, expect } from "vitest";
import { lookupDeposit, parseDaoCellStatus } from "./lookup";
import type { CellOutput, ClientFacade, DaoHeaderSnapshot } from "../ckb/types";
import { NETWORKS } from "../ckb/network";

const DAO_TYPE = {
  codeHash: NETWORKS.mainnet.daoTypeCodeHash,
  hashType: "type" as const,
  args: "0x",
};

const LOCK = {
  codeHash: "0x9bd7e06f3ecf4be0f2fcd2188b23f1b9fcc88e5d4b65a8637b17723bbda3cce8",
  hashType: "type" as const,
  args: "0x" + "ab".repeat(20),
};

const makeHeader = (overrides: Partial<DaoHeaderSnapshot> = {}): DaoHeaderSnapshot => ({
  blockHash: "0xabc",
  blockNumber: 1_000_000n,
  epochNumber: 2000n,
  timestamp: 1_700_000_000_000,
  ar: 10_000_000_000_000_000_000n,
  occupiedCapacity: 1_500_000_000_000_000_000n,
  ...overrides,
});

const makeOutput = (overrides: Partial<CellOutput> = {}): CellOutput => ({
  capacity: 100_000_000_000n, // 1000 CKB
  lock: LOCK,
  type: DAO_TYPE,
  ...overrides,
});

describe("parseDaoCellStatus", () => {
  it("classifies all-zero data as deposited", () => {
    expect(parseDaoCellStatus("0x0000000000000000")).toEqual({ kind: "deposited" });
  });

  it("classifies non-zero data as phase-1 with deposit block number", () => {
    // LE encoded 12345 → 39 30 00 00 00 00 00 00
    const status = parseDaoCellStatus("0x3930000000000000");
    expect(status).toEqual({ kind: "phase-1-withdraw", depositBlockNumber: 12_345n });
  });

  it("accepts hex without 0x prefix", () => {
    expect(parseDaoCellStatus("0000000000000000")).toEqual({ kind: "deposited" });
  });

  it("throws for wrong data length", () => {
    expect(() => parseDaoCellStatus("0x00")).toThrow();
    expect(() => parseDaoCellStatus("0x" + "00".repeat(9))).toThrow();
  });
});

describe("lookupDeposit", () => {
  const txHash = "0xdeadbeef";
  const depositHeader = makeHeader({ blockHash: "0xdeposit" });
  const tipHeader = makeHeader({
    blockHash: "0xtip",
    blockNumber: 1_100_000n,
    epochNumber: 2100n,
    ar: 10_500_000_000_000_000_000n,
  });

  const mockClient = (txRes: Parameters<ClientFacade["getTransactionWithHeader"]>[0] extends string
    ? Awaited<ReturnType<ClientFacade["getTransactionWithHeader"]>>
    : never): ClientFacade => ({
    getTransactionWithHeader: async () => txRes,
    getHeaderByNumber: async (n) =>
      makeHeader({ blockHash: "0xwithdraw", blockNumber: n, ar: 10_200_000_000_000_000_000n }),
    getTipHeader: async () => tipHeader,
    findDaoCellsByLock: async function* () {
      // not exercised by lookup tests
    },
  });

  it("looks up a simple deposit cell", async () => {
    const client = mockClient({
      outputs: [makeOutput()],
      outputsData: ["0x0000000000000000"],
      header: depositHeader,
    });

    const result = await lookupDeposit(client, "mainnet", txHash, 0);

    expect(result.txHash).toBe(txHash);
    expect(result.outputIndex).toBe(0);
    expect(result.totalCapacity).toBe(100_000_000_000n);
    expect(result.status).toEqual({ kind: "deposited" });
    expect(result.depositHeader).toEqual(depositHeader);
    expect(result.tipHeader).toEqual(tipHeader);
    expect(result.withdrawHeader).toBeUndefined();
  });

  it("resolves phase-1 withdrawing cell and fetches the deposit block header", async () => {
    const client = mockClient({
      outputs: [makeOutput()],
      // LE 999_000 = 58 3e 0f 00 00 00 00 00 (0x0F3E58)
      outputsData: ["0x583e0f0000000000"],
      header: depositHeader,
    });

    const result = await lookupDeposit(client, "mainnet", txHash, 0);

    expect(result.status).toEqual({ kind: "phase-1-withdraw", depositBlockNumber: 999_000n });
    expect(result.withdrawHeader).toBeDefined();
    expect(result.withdrawHeader?.blockNumber).toBe(999_000n);
  });

  it("computes occupied capacity from script + data sizes", async () => {
    const client = mockClient({
      outputs: [makeOutput()],
      outputsData: ["0x0000000000000000"],
      header: depositHeader,
    });
    const result = await lookupDeposit(client, "mainnet", txHash, 0);
    // capacity(8) + lock(32+1+20) + type(32+1+0) + data(8) = 102 bytes
    expect(result.occupiedCapacity).toBe(102n * 100_000_000n);
  });

  it("rejects non-DAO cells", async () => {
    const nonDao = {
      ...makeOutput(),
      type: { codeHash: "0x" + "ff".repeat(32), hashType: "type" as const, args: "0x" },
    };
    const client = mockClient({
      outputs: [nonDao],
      outputsData: ["0x0000000000000000"],
      header: depositHeader,
    });

    await expect(lookupDeposit(client, "mainnet", txHash, 0)).rejects.toThrow(/DAO/);
  });

  it("rejects cells with no type script", async () => {
    const client = mockClient({
      outputs: [{ ...makeOutput(), type: null }],
      outputsData: ["0x0000000000000000"],
      header: depositHeader,
    });
    await expect(lookupDeposit(client, "mainnet", txHash, 0)).rejects.toThrow(/no type script/);
  });

  it("rejects out-of-range output index", async () => {
    const client = mockClient({
      outputs: [makeOutput()],
      outputsData: ["0x0000000000000000"],
      header: depositHeader,
    });
    await expect(lookupDeposit(client, "mainnet", txHash, 1)).rejects.toThrow(/out of range/);
  });

  it("rejects missing transaction", async () => {
    const client: ClientFacade = {
      getTransactionWithHeader: async () => undefined,
      getHeaderByNumber: async () => undefined,
      getTipHeader: async () => tipHeader,
      findDaoCellsByLock: async function* () {},
    };
    await expect(lookupDeposit(client, "mainnet", txHash, 0)).rejects.toThrow(/not found/);
  });

  it("rejects unconfirmed transaction", async () => {
    const client = mockClient({
      outputs: [makeOutput()],
      outputsData: ["0x0000000000000000"],
      header: undefined,
    });
    await expect(lookupDeposit(client, "mainnet", txHash, 0)).rejects.toThrow(/confirmed/);
  });
});
