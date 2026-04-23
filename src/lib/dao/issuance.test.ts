import { describe, it, expect } from "vitest";
import {
  EPOCHS_PER_ERA,
  ERA_0_PRIMARY_EPOCH_REWARD,
  SECONDARY_EPOCH_REWARD,
  GENESIS_TOTAL_SUPPLY,
  primaryRewardAtEpoch,
  totalIssuedAtEpoch,
} from "./issuance";

const CKB_SHANNONS = 100_000_000n;

/**
 * Integer per-epoch rewards don't divide the stated era totals evenly in shannons,
 * so era sums fall short of the round CKB targets by a small fixed remainder.
 * These remainders are locked in by the CKB consensus constants and must be
 * preserved to match on-chain AR values exactly.
 */
const ERA_0_PRIMARY_SHANNON_REMAINDER = 1920n;
const ERA_SECONDARY_SHANNON_REMAINDER = 5520n;

describe("issuance constants — protocol invariants", () => {
  it("era 0 primary totals 16.8B CKB (minus 1920 shannons integer-division remainder)", () => {
    const eraZeroTotal = ERA_0_PRIMARY_EPOCH_REWARD * EPOCHS_PER_ERA;
    expect(eraZeroTotal).toBe(16_800_000_000n * CKB_SHANNONS - ERA_0_PRIMARY_SHANNON_REMAINDER);
  });

  it("secondary per era totals 5.376B CKB (minus integer-division remainder)", () => {
    const eraSecondaryTotal = SECONDARY_EPOCH_REWARD * EPOCHS_PER_ERA;
    expect(eraSecondaryTotal).toBe(5_376_000_000n * CKB_SHANNONS - ERA_SECONDARY_SHANNON_REMAINDER);
  });

  it("secondary per year totals 1.344B CKB (minus tiny per-year remainder)", () => {
    const epochsPerYear = EPOCHS_PER_ERA / 4n;
    const perYearTotal = SECONDARY_EPOCH_REWARD * epochsPerYear;
    const target = 1_344_000_000n * CKB_SHANNONS;
    expect(perYearTotal <= target).toBe(true);
    expect(target - perYearTotal < 2000n).toBe(true);
  });

  it("genesis supply is 33.6B CKB", () => {
    expect(GENESIS_TOTAL_SUPPLY).toBe(33_600_000_000n * CKB_SHANNONS);
  });
});

describe("primaryRewardAtEpoch", () => {
  it("era 0 returns ERA_0 constant", () => {
    expect(primaryRewardAtEpoch(0n)).toBe(ERA_0_PRIMARY_EPOCH_REWARD);
    expect(primaryRewardAtEpoch(EPOCHS_PER_ERA - 1n)).toBe(ERA_0_PRIMARY_EPOCH_REWARD);
  });

  it("era 1 is half of era 0 (first halving)", () => {
    expect(primaryRewardAtEpoch(EPOCHS_PER_ERA)).toBe(ERA_0_PRIMARY_EPOCH_REWARD >> 1n);
  });

  it("era 2 is a quarter of era 0", () => {
    expect(primaryRewardAtEpoch(EPOCHS_PER_ERA * 2n)).toBe(ERA_0_PRIMARY_EPOCH_REWARD >> 2n);
  });

  it("rejects negative epochs", () => {
    expect(() => primaryRewardAtEpoch(-1n)).toThrow(RangeError);
  });
});

describe("totalIssuedAtEpoch", () => {
  it("epoch 0 returns genesis supply", () => {
    expect(totalIssuedAtEpoch(0n)).toBe(GENESIS_TOTAL_SUPPLY);
  });

  it("end of era 0 adds era 0 primary + era secondary (exact integer constants)", () => {
    const expected =
      GENESIS_TOTAL_SUPPLY +
      ERA_0_PRIMARY_EPOCH_REWARD * EPOCHS_PER_ERA +
      SECONDARY_EPOCH_REWARD * EPOCHS_PER_ERA;
    expect(totalIssuedAtEpoch(EPOCHS_PER_ERA)).toBe(expected);
  });

  it("end of era 1 adds era 0 + (era 0 / 2) primary + 2× era secondary", () => {
    const era0Primary = ERA_0_PRIMARY_EPOCH_REWARD * EPOCHS_PER_ERA;
    const era1Primary = (ERA_0_PRIMARY_EPOCH_REWARD >> 1n) * EPOCHS_PER_ERA;
    const secondary2Eras = SECONDARY_EPOCH_REWARD * EPOCHS_PER_ERA * 2n;
    const expected = GENESIS_TOTAL_SUPPLY + era0Primary + era1Primary + secondary2Eras;
    expect(totalIssuedAtEpoch(EPOCHS_PER_ERA * 2n)).toBe(expected);
  });

  it("is monotonic", () => {
    const a = totalIssuedAtEpoch(100n);
    const b = totalIssuedAtEpoch(1000n);
    const c = totalIssuedAtEpoch(10000n);
    expect(a < b).toBe(true);
    expect(b < c).toBe(true);
  });

  it("primary asymptotically approaches but never exceeds 33.6B CKB limit", () => {
    const t = totalIssuedAtEpoch(EPOCHS_PER_ERA * 30n);
    const primaryIssued = t - GENESIS_TOTAL_SUPPLY - SECONDARY_EPOCH_REWARD * EPOCHS_PER_ERA * 30n;
    const primaryAsymptote = 33_600_000_000n * CKB_SHANNONS;
    expect(primaryIssued < primaryAsymptote).toBe(true);
    const gap = primaryAsymptote - primaryIssued;
    // Within 100k CKB of the asymptote after 30 halvings (remainder accumulates per era)
    expect(gap < 100_000n * CKB_SHANNONS).toBe(true);
  });
});
