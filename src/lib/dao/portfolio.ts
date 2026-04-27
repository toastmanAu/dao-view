import type { DaoDepositInfo } from "../ckb/types";
import { computeDaoAccrual } from "./math";

export interface PortfolioSummary {
  /** Number of deposits whose info has been loaded into this summary. */
  loadedCount: number;
  /** Sum of `totalCapacity` across all loaded deposits, in shannons. */
  totalDeposited: bigint;
  /** Sum of accrued compensation at each deposit's reference AR, in shannons. */
  totalAccrued: bigint;
  /** Number of loaded deposits currently accruing (status = deposited). */
  accruingCount: number;
  /** Number of loaded deposits currently in phase-1 (frozen). */
  phase1Count: number;
}

export const EMPTY_SUMMARY: PortfolioSummary = {
  loadedCount: 0,
  totalDeposited: 0n,
  totalAccrued: 0n,
  accruingCount: 0,
  phase1Count: 0,
};

/**
 * Aggregate per-deposit info into a portfolio-level summary. Pure — no
 * chain calls, no rendering. Phase-1 cells contribute their frozen
 * compensation (computed against the withdraw header, not tip).
 */
export function summarizePortfolio(
  deposits: readonly DaoDepositInfo[],
): PortfolioSummary {
  let totalDeposited = 0n;
  let totalAccrued = 0n;
  let accruingCount = 0;
  let phase1Count = 0;

  for (const info of deposits) {
    totalDeposited += info.totalCapacity;

    const referenceHeader =
      info.status.kind === "phase-1-withdraw" && info.withdrawHeader
        ? info.withdrawHeader
        : info.tipHeader;

    const { compensation } = computeDaoAccrual({
      totalCapacity: info.totalCapacity,
      occupiedCapacity: info.occupiedCapacity,
      depositAr: info.depositHeader.ar,
      targetAr: referenceHeader.ar,
    });
    totalAccrued += compensation;

    if (info.status.kind === "deposited") accruingCount++;
    else phase1Count++;
  }

  return {
    loadedCount: deposits.length,
    totalDeposited,
    totalAccrued,
    accruingCount,
    phase1Count,
  };
}
