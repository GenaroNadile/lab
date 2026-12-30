import { describe, expect, it } from "vitest";
import {
  columnWells,
  createEmptyPlate,
  dilutionText,
  positiveNumber,
  rowWells,
  subtractPlate,
  subtractValue,
  withWell,
  withWells,
} from "./plate";

describe("subtractPlate", () => {
  it("subtracts well by well, without float noise", () => {
    const plate = withWell(createEmptyPlate(), { row: 1, col: 2 }, "1.1");
    const reference = withWell(createEmptyPlate(), { row: 1, col: 2 }, "0.2");
    expect(subtractPlate(plate, reference)[1][2]).toBe(0.9);
  });

  it("keeps negative results", () => {
    const plate = withWell(createEmptyPlate(), { row: 0, col: 0 }, "0.1");
    const reference = withWell(createEmptyPlate(), { row: 0, col: 0 }, "0.3");
    expect(subtractPlate(plate, reference)[0][0]).toBe(-0.2);
  });

  it("leaves a well empty when either plate has no value there", () => {
    const plate = withWell(createEmptyPlate(), { row: 0, col: 0 }, "1");
    expect(subtractPlate(plate, createEmptyPlate())[0][0]).toBeNull();
    expect(subtractPlate(createEmptyPlate(), plate)[0][0]).toBeNull();
  });
});

describe("subtractValue", () => {
  const minusBlanks = (input: string) =>
    subtractValue(withWell(createEmptyPlate(), { row: 0, col: 0 }, input), 0.1);

  it("subtracts from every value, without float noise", () => {
    expect(minusBlanks("0.3")[0][0]).toBe(0.2);
  });

  it("gives a negative value below the amount, also for a reading of 0", () => {
    expect(minusBlanks("0.04")[0][0]).toBe(-0.06);
    expect(minusBlanks("0")[0][0]).toBe(-0.1);
  });

  it("leaves the empty wells empty", () => {
    expect(minusBlanks("").flat().every((value) => value === null)).toBe(true);
  });
});

describe("withWells", () => {
  it("sets the same value in the wells given, and leaves the rest", () => {
    const before = withWell(createEmptyPlate(), { row: 0, col: 0 }, "5");
    const after = withWells(before, columnWells(2), 10);
    expect(after.map((row) => row[2])).toEqual(Array(8).fill(10));
    expect(after[0][0]).toBe(5);
    expect(after.flat().filter((v) => v !== null)).toHaveLength(9);
    expect(before[0][2]).toBeNull();
  });
});

describe("positiveNumber", () => {
  it("reads numbers above 0, with decimals", () => {
    expect(positiveNumber("10")).toBe(10);
    expect(positiveNumber("0.5")).toBe(0.5);
  });

  it("rejects 0, negatives, empty and text", () => {
    for (const input of ["0", "0.0", "-5", "", " ", "abc", "Infinity"]) {
      expect(positiveNumber(input)).toBeNull();
    }
  });
});

describe("columnWells / rowWells", () => {
  it("gives a column's wells, from A to H", () => {
    const wells = columnWells(2);
    expect(wells).toHaveLength(8);
    expect(wells[0]).toEqual({ row: 0, col: 2 });
    expect(wells[7]).toEqual({ row: 7, col: 2 });
  });

  it("gives a row's wells, from 1 to 12", () => {
    const wells = rowWells(3);
    expect(wells).toHaveLength(12);
    expect(wells[0]).toEqual({ row: 3, col: 0 });
    expect(wells[11]).toEqual({ row: 3, col: 11 });
  });
});

describe("dilutionText", () => {
  it("writes the factor as a dilution", () => {
    expect(dilutionText(10)).toBe("1:10");
    expect(dilutionText(2.5)).toBe("1:2.5");
  });
});
