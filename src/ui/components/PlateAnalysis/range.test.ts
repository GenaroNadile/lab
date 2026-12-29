import { describe, expect, it } from "vitest";
import { createEmptyPlate, withWell } from "../PlateTable/plate";
import { fitCalibration, type FitModel } from "./calibration";
import { isInRange } from "./range";
import { wellResult } from "./sampleResults";

const A1 = { row: 0, col: 0 };

/** The result of a sample with that absorbance, on the curve fitted to the
 *  standards given as [concentration, absorbance] */
const resultOf = (
  model: FitModel,
  standards: [number, number][],
  absorbance: number,
) => {
  const concentrations = standards.map(([concentration]) => concentration);
  return wellResult(
    {
      plate: withWell(createEmptyPlate(), A1, String(absorbance)),
      isSample: () => true,
      dilutions: createEmptyPlate(),
      generalDilution: 1,
      factorOf: () => 1,
      blanksAverage: 0,
      fit: fitCalibration(
        model,
        standards.map(([concentration, value]) => ({ concentration, value })),
      )!,
      range: {
        min: Math.min(...concentrations),
        max: Math.max(...concentrations),
      },
    },
    A1,
  );
};

/** Standards that sit perfectly on a curve of each model */
const curve = (f: (x: number) => number, xs: number[]) =>
  xs.map((x): [number, number] => [x, f(x)]);
const XS = [10, 20, 50, 100, 200];
const CURVES: [FitModel, [number, number][]][] = [
  ["linear", curve((x) => 0.001 * x + 0.05, XS)],
  ["quadratic", curve((x) => 0.05 + 0.003 * x - 2e-6 * x ** 2, XS)],
  ["loglog", curve((x) => 0.013 * x ** 0.9, XS)],
  ["4pl", curve((x) => 2.5 - 2.4 / (1 + (x / 70) ** 1.2), XS)],
];

describe("a sample equal to the lowest or highest standard", () => {
  it("isn't extrapolated when rounding gives 9.99999999999999 for 10", () => {
    const standards: [number, number][] = [
      [10, 0.06],
      [20, 0.07],
      [50, 0.1],
      [100, 0.15],
    ];
    expect(resultOf("linear", standards, 0.06).status).toBe("ok");
    expect(resultOf("linear", standards, 0.15).status).toBe("ok");
  });

  it.each(CURVES)("isn't extrapolated in any fit: %s", (model, standards) => {
    for (const [, absorbance] of [standards[0], standards.at(-1)!])
      expect(resultOf(model, standards, absorbance).status).toBe("ok");
  });

  it.each(["linear", "quadratic"] as const)(
    "has a concentration when that standard is 0: %s",
    (model) => {
      for (const slope of [0.001, 0.003, 0.007, 0.011, 0.013]) {
        const standards = curve((x) => slope * x + 0.07, [0, 10, 20, 50, 100]);
        const result = resultOf(model, standards, 0.07);
        expect(result.status).toBe("ok");
        expect("concentration" in result && result.concentration).toBeCloseTo(0, 9);
      }
    },
  );
});

describe("a sample outside the standards", () => {
  it.each(CURVES)("is still extrapolated when just outside: %s", (model, standards) => {
    // 0.001 of absorbance, the last digit most readers give
    const [low, high] = [standards[0][1], standards.at(-1)![1]];
    expect(resultOf(model, standards, low - 0.001).status).toBe("extrapolated");
    expect(resultOf(model, standards, high + 0.001).status).toBe("extrapolated");
  });

  it("still has no concentration when it would be negative", () => {
    const standards = curve((x) => 0.001 * x + 0.07, [0, 10, 100]);
    expect(resultOf("linear", standards, 0.069).status).toBe("invalid");
  });
});

describe("isInRange", () => {
  it("includes both ends, and not what is really outside", () => {
    const range = { min: 1, max: 1000 };
    for (const x of [1, 1000, 0.9999999999, 1000.0000001])
      expect(isInRange(x, range)).toBe(true);
    for (const x of [0.999, 1000.001]) expect(isInRange(x, range)).toBe(false);
  });
});
