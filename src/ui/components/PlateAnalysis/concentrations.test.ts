import { describe, expect, it } from "vitest";
import { withConcentration } from "./concentrations";

const A1 = { row: 0, col: 0 };
const B1 = { row: 1, col: 0 };
const standards = [
  { well: A1, concentration: 4 },
  { well: B1, concentration: null },
];

const typed = (input: string) =>
  withConcentration(standards, A1, input).map((s) => s.concentration);

describe("withConcentration", () => {
  it("sets the concentration of that standard only", () => {
    expect(typed("2.5")).toEqual([2.5, null]);
  });

  it("accepts 0 and small numbers", () => {
    expect(typed("0")).toEqual([0, null]);
    expect(typed("1e-3")).toEqual([0.001, null]);
  });

  it("rejects negative numbers, keeping the previous concentration", () => {
    expect(typed("-4")).toEqual([4, null]);
    expect(typed("-0.001")).toEqual([4, null]);
  });

  it("clears it when nothing is typed", () => {
    expect(typed("")).toEqual([null, null]);
  });
});
