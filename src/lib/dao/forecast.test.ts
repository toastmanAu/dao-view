import { describe, it, expect } from "vitest";
import { forecastAr, dateToEpoch, epochToDate } from "./forecast";
import { EPOCHS_PER_ERA } from "./issuance";

describe("forecastAr", () => {
  const baseAr = 10_000_000_000_000_000_000n;
  const observedOccupied = 15_000_000_000n * 100_000_000n; // 15B CKB occupied

  it("returns fromAr unchanged when toEpoch == fromEpoch", () => {
    const result = forecastAr({
      fromAr: baseAr,
      fromEpoch: 2000n,
      toEpoch: 2000n,
      observedOccupied,
    });
    expect(result).toBe(baseAr);
  });

  it("grows AR monotonically each epoch", () => {
    const oneEpoch = forecastAr({
      fromAr: baseAr,
      fromEpoch: 2000n,
      toEpoch: 2001n,
      observedOccupied,
    });
    const tenEpochs = forecastAr({
      fromAr: baseAr,
      fromEpoch: 2000n,
      toEpoch: 2010n,
      observedOccupied,
    });
    expect(oneEpoch > baseAr).toBe(true);
    expect(tenEpochs > oneEpoch).toBe(true);
  });

  it("1-year growth at era 1 is within plausible DAO APY range (0.5%–5%)", () => {
    // ~2190 epochs per year
    const projected = forecastAr({
      fromAr: baseAr,
      fromEpoch: EPOCHS_PER_ERA + 100n,
      toEpoch: EPOCHS_PER_ERA + 100n + 2190n,
      observedOccupied,
    });
    const growth = Number(((projected - baseAr) * 10_000n) / baseAr) / 10_000;
    expect(growth).toBeGreaterThan(0.005);
    expect(growth).toBeLessThan(0.05);
  });

  it("halving boundary: forecasting across an era transition reduces incremental growth", () => {
    // Growth in last 1000 epochs of era 0 vs first 1000 of era 1
    // Secondary is constant, but total_issued grows differently across halving
    const growthEndEra0 = forecastAr({
      fromAr: baseAr,
      fromEpoch: EPOCHS_PER_ERA - 1000n,
      toEpoch: EPOCHS_PER_ERA,
      observedOccupied,
    });
    const growthStartEra1 = forecastAr({
      fromAr: baseAr,
      fromEpoch: EPOCHS_PER_ERA,
      toEpoch: EPOCHS_PER_ERA + 1000n,
      observedOccupied,
    });
    // Era 1 growth is slower because total_issued is larger; still positive
    expect(growthEndEra0 > baseAr).toBe(true);
    expect(growthStartEra1 > baseAr).toBe(true);
    expect(growthStartEra1 < growthEndEra0).toBe(true);
  });

  it("rejects toEpoch < fromEpoch", () => {
    expect(() =>
      forecastAr({ fromAr: baseAr, fromEpoch: 100n, toEpoch: 50n, observedOccupied }),
    ).toThrow(RangeError);
  });

  it("rejects non-positive fromAr", () => {
    expect(() =>
      forecastAr({ fromAr: 0n, fromEpoch: 100n, toEpoch: 200n, observedOccupied }),
    ).toThrow(RangeError);
  });

  it("rejects when observed occupied exceeds issued supply", () => {
    const impossibleOccupied = 10n ** 20n;
    expect(() =>
      forecastAr({
        fromAr: baseAr,
        fromEpoch: 100n,
        toEpoch: 200n,
        observedOccupied: impossibleOccupied,
      }),
    ).toThrow(RangeError);
  });

  it("is deterministic for identical inputs", () => {
    const args = { fromAr: baseAr, fromEpoch: 1000n, toEpoch: 3000n, observedOccupied };
    expect(forecastAr(args)).toBe(forecastAr(args));
  });
});

describe("dateToEpoch / epochToDate", () => {
  const refEpoch = 10_000n;
  const refTimestamp = Date.UTC(2026, 3, 23);

  it("round-trips a date via epoch and back", () => {
    const originalEpoch = 12_190n;
    const date = epochToDate(originalEpoch, refEpoch, refTimestamp);
    expect(dateToEpoch(date, refEpoch, refTimestamp)).toBe(originalEpoch);
  });

  it("maps 1 epoch forward to +14400 seconds", () => {
    const date = epochToDate(refEpoch + 1n, refEpoch, refTimestamp);
    expect(date.getTime() - refTimestamp).toBe(14_400 * 1000);
  });

  it("maps same date to same epoch", () => {
    const now = new Date(refTimestamp);
    expect(dateToEpoch(now, refEpoch, refTimestamp)).toBe(refEpoch);
  });

  it("throws for a date resolving to a negative epoch", () => {
    const longAgo = new Date(0);
    expect(() => dateToEpoch(longAgo, 10n, refTimestamp)).toThrow(RangeError);
  });
});
