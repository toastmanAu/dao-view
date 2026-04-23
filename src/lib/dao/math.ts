import type { DaoAccrualInput, DaoAccrualResult, Shannons } from "./types";

const SHANNONS_PER_CKB = 100_000_000n;

export function ckbToShannons(ckb: number | bigint): Shannons {
  if (typeof ckb === "bigint") {
    if (ckb < 0n) throw new RangeError(`negative ckb amount: ${ckb}`);
    return ckb * SHANNONS_PER_CKB;
  }
  if (!Number.isFinite(ckb) || ckb < 0) {
    throw new RangeError(`invalid ckb amount: ${ckb}`);
  }
  return BigInt(Math.round(ckb * 1e8));
}

export function shannonsToCkb(shannons: Shannons): string {
  const sign = shannons < 0n ? "-" : "";
  const abs = shannons < 0n ? -shannons : shannons;
  const whole = abs / SHANNONS_PER_CKB;
  const frac = abs % SHANNONS_PER_CKB;
  return `${sign}${whole}.${frac.toString().padStart(8, "0")}`;
}

/**
 * Nervos DAO compensation per RFC-0023.
 * compensation = (c_t - c_o) × (AR_n - AR_m) / AR_m
 * Equivalent to the RFC form (c_t - c_o) × AR_n / AR_m - (c_t - c_o) under integer division.
 */
export function computeDaoAccrual({
  totalCapacity,
  occupiedCapacity,
  depositAr,
  targetAr,
}: DaoAccrualInput): DaoAccrualResult {
  if (occupiedCapacity > totalCapacity) {
    throw new RangeError("occupied capacity exceeds total capacity");
  }
  if (depositAr <= 0n) {
    throw new RangeError("deposit AR must be positive");
  }
  if (targetAr < depositAr) {
    throw new RangeError("target AR cannot precede deposit AR");
  }

  const countedCapacity = totalCapacity - occupiedCapacity;
  const compensation = (countedCapacity * (targetAr - depositAr)) / depositAr;
  const maxWithdrawable = countedCapacity + compensation + occupiedCapacity;

  return { countedCapacity, compensation, maxWithdrawable };
}
