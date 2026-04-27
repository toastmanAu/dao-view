import { describe, it, expect } from "vitest";
import { summarizePortfolio, EMPTY_SUMMARY } from "./portfolio";
import type { DaoDepositInfo, DaoHeaderSnapshot } from "../ckb/types";

const makeHeader = (overrides: Partial<DaoHeaderSnapshot> = {}): DaoHeaderSnapshot => ({
  blockHash: "0xhash",
  blockNumber: 1_000_000n,
  epochNumber: 2000n,
  timestamp: 1_700_000_000_000,
  ar: 10_000_000_000_000_000_000n,
  occupiedCapacity: 1_500_000_000_000_000_000n,
  ...overrides,
});

const makeDeposit = (overrides: Partial<DaoDepositInfo> = {}): DaoDepositInfo => ({
  network: "mainnet",
  txHash: "0xtx",
  outputIndex: 0,
  totalCapacity: 100_000_000_000n, // 1000 CKB
  occupiedCapacity: 10_200_000_000n, // 102 CKB
  status: { kind: "deposited" },
  depositHeader: makeHeader({ ar: 10_000_000_000_000_000_000n }),
  tipHeader: makeHeader({ ar: 10_500_000_000_000_000_000n, blockNumber: 1_100_000n }),
  ...overrides,
});

describe("summarizePortfolio", () => {
  it("returns empty summary for empty input", () => {
    expect(summarizePortfolio([])).toEqual(EMPTY_SUMMARY);
  });

  it("sums totalCapacity across deposits", () => {
    const result = summarizePortfolio([
      makeDeposit({ totalCapacity: 100_000_000_000n }),
      makeDeposit({ totalCapacity: 250_000_000_000n }),
    ]);
    expect(result.totalDeposited).toBe(350_000_000_000n);
    expect(result.loadedCount).toBe(2);
  });

  it("computes accrued compensation against tip for deposited cells", () => {
    // 1000 CKB total, 102 occupied → 898 CKB counted = 89_800_000_000n
    // depositAr = 1e19, tipAr = 1.05e19 → ratio (0.05e19)/1e19 = 0.05
    // compensation = 89_800_000_000 × 0.05 = 4_490_000_000n
    const result = summarizePortfolio([makeDeposit()]);
    expect(result.totalAccrued).toBe(4_490_000_000n);
    expect(result.accruingCount).toBe(1);
    expect(result.phase1Count).toBe(0);
  });

  it("uses withdrawHeader (not tip) for phase-1 cells", () => {
    const phase1 = makeDeposit({
      status: { kind: "phase-1-withdraw", depositBlockNumber: 1_000_000n },
      withdrawHeader: makeHeader({
        ar: 10_200_000_000_000_000_000n,
        blockNumber: 1_050_000n,
      }),
      // tip is much later but should be IGNORED for phase-1
      tipHeader: makeHeader({ ar: 99_999_999_999_999_999_999n, blockNumber: 9_999_999n }),
    });
    // 898 CKB counted × 0.02 = 1_796_000_000n
    const result = summarizePortfolio([phase1]);
    expect(result.totalAccrued).toBe(1_796_000_000n);
    expect(result.phase1Count).toBe(1);
    expect(result.accruingCount).toBe(0);
  });

  it("falls back to tipHeader if a phase-1 deposit is missing withdrawHeader", () => {
    // Defensive: shouldn't happen via lookupDeposit, but the type allows it.
    const phase1 = makeDeposit({
      status: { kind: "phase-1-withdraw", depositBlockNumber: 1_000_000n },
      withdrawHeader: undefined,
    });
    const result = summarizePortfolio([phase1]);
    expect(result.totalAccrued).toBe(4_490_000_000n);
    expect(result.phase1Count).toBe(1);
  });

  it("counts accruing vs phase-1 separately", () => {
    const result = summarizePortfolio([
      makeDeposit(),
      makeDeposit(),
      makeDeposit({
        status: { kind: "phase-1-withdraw", depositBlockNumber: 1_000_000n },
        withdrawHeader: makeHeader({ ar: 10_200_000_000_000_000_000n }),
      }),
    ]);
    expect(result.accruingCount).toBe(2);
    expect(result.phase1Count).toBe(1);
    expect(result.loadedCount).toBe(3);
  });

  it("returns zero accrued when target AR equals deposit AR", () => {
    const result = summarizePortfolio([
      makeDeposit({
        tipHeader: makeHeader({ ar: 10_000_000_000_000_000_000n }),
      }),
    ]);
    expect(result.totalAccrued).toBe(0n);
  });

  it("handles mixed networks transparently (caller filters as needed)", () => {
    // Summary doesn't filter by network; if caller mixes them, totals still aggregate.
    const result = summarizePortfolio([
      makeDeposit({ network: "mainnet" }),
      makeDeposit({ network: "testnet", totalCapacity: 50_000_000_000n }),
    ]);
    expect(result.totalDeposited).toBe(150_000_000_000n);
    expect(result.loadedCount).toBe(2);
  });
});
