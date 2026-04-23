import { describe, it, expect } from "vitest";
import { computeDaoAccrual, ckbToShannons, shannonsToCkb } from "./math";

describe("ckbToShannons", () => {
  it("converts whole CKB to shannons", () => {
    expect(ckbToShannons(1)).toBe(100_000_000n);
    expect(ckbToShannons(1000)).toBe(100_000_000_000n);
  });

  it("converts fractional CKB to shannons", () => {
    expect(ckbToShannons(0.5)).toBe(50_000_000n);
    expect(ckbToShannons(1.23456789)).toBe(123_456_789n);
  });

  it("accepts bigint input as already-integer CKB", () => {
    expect(ckbToShannons(1000n)).toBe(100_000_000_000n);
  });

  it("rejects negative amounts", () => {
    expect(() => ckbToShannons(-1)).toThrow(RangeError);
  });

  it("rejects non-finite amounts", () => {
    expect(() => ckbToShannons(NaN)).toThrow(RangeError);
    expect(() => ckbToShannons(Infinity)).toThrow(RangeError);
  });
});

describe("shannonsToCkb", () => {
  it("formats whole CKB", () => {
    expect(shannonsToCkb(100_000_000n)).toBe("1.00000000");
  });

  it("formats sub-CKB amounts with leading zeros", () => {
    expect(shannonsToCkb(1n)).toBe("0.00000001");
    expect(shannonsToCkb(12_345n)).toBe("0.00012345");
  });

  it("formats large amounts", () => {
    expect(shannonsToCkb(100_898_000_000n)).toBe("1008.98000000");
  });

  it("formats zero", () => {
    expect(shannonsToCkb(0n)).toBe("0.00000000");
  });
});

describe("computeDaoAccrual", () => {
  it("computes RFC-0023 example: 1% AR growth on 898 CKB counted", () => {
    const result = computeDaoAccrual({
      totalCapacity: ckbToShannons(1000),
      occupiedCapacity: ckbToShannons(102),
      depositAr: 10_000_000n,
      targetAr: 10_100_000n,
    });

    expect(result.countedCapacity).toBe(ckbToShannons(898));
    expect(result.compensation).toBe(ckbToShannons(8.98));
    expect(result.maxWithdrawable).toBe(ckbToShannons(1008.98));
  });

  it("returns zero compensation when AR has not moved", () => {
    const result = computeDaoAccrual({
      totalCapacity: ckbToShannons(1000),
      occupiedCapacity: ckbToShannons(102),
      depositAr: 10_000_000n,
      targetAr: 10_000_000n,
    });

    expect(result.compensation).toBe(0n);
    expect(result.maxWithdrawable).toBe(ckbToShannons(1000));
  });

  it("returns zero compensation when deposit is fully occupied", () => {
    const result = computeDaoAccrual({
      totalCapacity: ckbToShannons(102),
      occupiedCapacity: ckbToShannons(102),
      depositAr: 10_000_000n,
      targetAr: 20_000_000n,
    });

    expect(result.countedCapacity).toBe(0n);
    expect(result.compensation).toBe(0n);
    expect(result.maxWithdrawable).toBe(ckbToShannons(102));
  });

  it("handles realistic 4% growth over multi-year deposit", () => {
    const result = computeDaoAccrual({
      totalCapacity: ckbToShannons(10_000),
      occupiedCapacity: ckbToShannons(102),
      depositAr: 1_000_000_000_000n,
      targetAr: 1_040_000_000_000n,
    });

    expect(result.countedCapacity).toBe(ckbToShannons(9898));
    expect(result.compensation).toBe(ckbToShannons(395.92));
  });

  it("throws when occupied exceeds total", () => {
    expect(() =>
      computeDaoAccrual({
        totalCapacity: ckbToShannons(100),
        occupiedCapacity: ckbToShannons(200),
        depositAr: 1n,
        targetAr: 1n,
      }),
    ).toThrow(RangeError);
  });

  it("throws when target AR is less than deposit AR", () => {
    expect(() =>
      computeDaoAccrual({
        totalCapacity: ckbToShannons(1000),
        occupiedCapacity: ckbToShannons(102),
        depositAr: 2_000_000n,
        targetAr: 1_000_000n,
      }),
    ).toThrow(RangeError);
  });

  it("throws when deposit AR is zero or negative", () => {
    expect(() =>
      computeDaoAccrual({
        totalCapacity: ckbToShannons(1000),
        occupiedCapacity: ckbToShannons(102),
        depositAr: 0n,
        targetAr: 1n,
      }),
    ).toThrow(RangeError);
  });
});
