import { describe, expect, it } from "vitest";
import {
  countValues,
  emptyPlate,
  filledCells,
  formatDayFraction,
  isLargePlateWell,
  rowLetter,
  text,
  toNumber,
  wellPosition,
} from "./cells";

describe("text", () => {
  it("trims and turns non-breaking spaces into spaces", () => {
    expect(text("  A\u00a0450 ")).toBe("A 450");
  });

  it("is empty for anything that isn't a string", () => {
    expect(text(null)).toBe("");
    expect(text(undefined)).toBe("");
    expect(text(1.5)).toBe("");
    expect(text(true)).toBe("");
  });
});

describe("toNumber", () => {
  it("keeps numbers", () => {
    expect(toNumber(0.052)).toBe(0.052);
    expect(toNumber(0)).toBe(0);
  });

  it("reads decimal points and decimal commas", () => {
    expect(toNumber("0.123")).toBe(0.123);
    expect(toNumber("0,123")).toBe(0.123);
    expect(toNumber(",5")).toBe(0.5);
    expect(toNumber(" 1,5 ")).toBe(1.5);
  });

  it("reads signs and exponents", () => {
    expect(toNumber("-0.01")).toBe(-0.01);
    expect(toNumber("+2")).toBe(2);
    expect(toNumber("1.2E-3")).toBe(0.0012);
  });

  it("is null for empty cells and readers' special values", () => {
    for (const value of [null, undefined, "", "OVRFLW", "Overflow", "*", "?????", "NaN", "<0.000", "Range?"])
      expect(toNumber(value)).toBeNull();
  });

  it("is null for infinite numbers and booleans", () => {
    expect(toNumber(Infinity)).toBeNull();
    expect(toNumber(Number.NaN)).toBeNull();
    expect(toNumber(true)).toBeNull();
  });

  it("doesn't take thousands separators as numbers", () => {
    expect(toNumber("1.234,5")).toBeNull();
    expect(toNumber("1,234.5")).toBeNull();
  });
});

describe("wellPosition", () => {
  it("reads A1, A01 and lowercase names", () => {
    expect(wellPosition("A1")).toEqual({ row: 0, col: 0 });
    expect(wellPosition("A01")).toEqual({ row: 0, col: 0 });
    expect(wellPosition("h12")).toEqual({ row: 7, col: 11 });
    expect(wellPosition(" C7 ")).toEqual({ row: 2, col: 6 });
  });

  it("is null outside a 96-well plate", () => {
    for (const value of ["I1", "A13", "A0", "P24", "AA1", "A", "1", "", null])
      expect(wellPosition(value)).toBeNull();
  });
});

describe("isLargePlateWell", () => {
  it("is true for wells of 384 and 1536-well plates", () => {
    for (const value of ["I1", "P24", "A13", "H24", "AA1", "AF48"])
      expect(isLargePlateWell(value)).toBe(true);
  });

  it("is false for 96-well names and other text", () => {
    for (const value of ["A1", "H12", "A01", "Well", "", null])
      expect(isLargePlateWell(value)).toBe(false);
  });
});

describe("rowLetter", () => {
  it("reads A-H on their own", () => {
    expect(rowLetter("A")).toBe(0);
    expect(rowLetter("h")).toBe(7);
    expect(rowLetter(" D ")).toBe(3);
  });

  it("is null for anything else", () => {
    for (const value of ["I", "A1", "AB", "", null, 1]) expect(rowLetter(value)).toBeNull();
  });
});

describe("emptyPlate / countValues", () => {
  it("is 8 × 12 and empty", () => {
    const plate = emptyPlate();
    expect(plate).toHaveLength(8);
    plate.forEach((row) => expect(row).toEqual(Array(12).fill(null)));
    expect(countValues(plate)).toBe(0);
  });

  it("creates independent rows", () => {
    const plate = emptyPlate();
    plate[0][0] = 1;
    expect(plate[1][0]).toBeNull();
  });

  it("counts zeros as values", () => {
    const plate = emptyPlate();
    plate[0][0] = 0;
    plate[7][11] = 1.5;
    expect(countValues(plate)).toBe(2);
  });
});

describe("filledCells", () => {
  it("keeps the non-empty cells, numbers as text", () => {
    expect(filledCells(["Results", null, " ", 450, "\u00a0"])).toEqual(["Results", "450"]);
    expect(filledCells(undefined)).toEqual([]);
  });
});

describe("formatDayFraction", () => {
  it("turns Excel's fraction of a day into h:mm:ss", () => {
    expect(formatDayFraction(0)).toBe("0:00:00");
    expect(formatDayFraction(0.0127)).toBe("0:18:17");
    expect(formatDayFraction(0.5)).toBe("12:00:00");
    expect(formatDayFraction(1 / 24 + 61 / 86400)).toBe("1:01:01");
  });
});
