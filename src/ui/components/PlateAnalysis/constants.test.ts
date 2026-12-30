import { describe, expect, it } from "vitest";
import { formatNumber, wellName, withUnit } from "./constants";

describe("formatNumber", () => {
  it("rounds to 4 significant digits, without trailing zeros", () => {
    expect(formatNumber(0.12345)).toBe("0.1235");
    expect(formatNumber(2.5)).toBe("2.5");
    expect(formatNumber(0)).toBe("0");
  });

  it("writes large numbers whole, rounded", () => {
    expect(formatNumber(1500)).toBe("1500");
    expect(formatNumber(123456)).toBe("123500");
  });

  it("keeps the digits of very small numbers", () => {
    expect(formatNumber(0.0000123456)).toBe("0.00001235");
    expect(formatNumber(-1.5e-7)).toBe("-1.5e-7");
  });

  it("writes negative numbers", () => {
    expect(formatNumber(-0.123456)).toBe("-0.1235");
  });
});

describe("wellName", () => {
  it("names the wells as printed on the plate", () => {
    expect(wellName({ row: 0, col: 0 })).toBe("A1");
    expect(wellName({ row: 1, col: 6 })).toBe("B7");
    expect(wellName({ row: 7, col: 11 })).toBe("H12");
  });
});

describe("withUnit", () => {
  it("adds the unit only when there is one", () => {
    expect(withUnit("Concentración", "µM")).toBe("Concentración (µM)");
    expect(withUnit("Concentración")).toBe("Concentración");
  });
});
