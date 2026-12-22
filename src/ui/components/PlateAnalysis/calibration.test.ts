import { describe, expect, it } from "vitest";
import { fitCalibration } from "./calibration";

const readingsOf = (f: (x: number) => number, concentrations: number[]) =>
  concentrations.map((x) => ({ concentration: x, value: f(x) }));

const BSA = [0, 125, 250, 500, 750, 1000, 1500, 2000];

describe("fitCalibration: quadratic", () => {
  it("recovers a bending curve and reads concentrations back from it", () => {
    const f = (x: number) => -1.5e-7 * x ** 2 + 0.001 * x + 0.02;
    const fit = fitCalibration("quadratic", readingsOf(f, BSA))!;
    const [a, b, c] = fit.params.map((p) => p.value);
    expect(a).toBeCloseTo(-1.5e-7, 12);
    expect(b).toBeCloseTo(0.001, 9);
    expect(c).toBeCloseTo(0.02, 9);
    expect(fit.r2).toBeCloseTo(1, 9);
    expect(fit.warning).toBeUndefined();
    for (const x of [10, 400, 1200, 1900]) expect(fit.inverse(f(x))).toBeCloseTo(x, 4);
  });

  it("is the least-squares solution with noisy replicates", () => {
    // Solved by hand: means 1, 2, 5 at x = 0, 1, 2 give y = x² + 1
    const values = [[0, 0.9], [0, 1.1], [1, 1.8], [1, 2.2], [2, 4.7], [2, 5.3]];
    const fit = fitCalibration(
      "quadratic",
      values.map(([concentration, value]) => ({ concentration, value })),
    )!;
    const [a, b, c] = fit.params.map((p) => p.value);
    expect(a).toBeCloseTo(1, 9);
    expect(b).toBeCloseTo(0, 9);
    expect(c).toBeCloseTo(1, 9);
    // Squared residuals 0.28 of a total 17.6133...
    expect(fit.r2).toBeCloseTo(1 - 0.28 / (52 / 3 + 0.28), 9);
  });

  it("works on a straight line, a falling curve and one that bends upwards", () => {
    const curves = [
      (x: number) => 0.001 * x,
      (x: number) => 2 - 0.0012 * x + 2e-7 * x ** 2,
      (x: number) => 0.1 + 0.0002 * x + 3e-7 * x ** 2,
    ];
    for (const f of curves) {
      const fit = fitCalibration("quadratic", readingsOf(f, BSA))!;
      for (const x of [100, 900, 1800]) expect(fit.inverse(f(x))).toBeCloseTo(x, 3);
    }
  });

  it("gives no concentration above the curve's maximum or below zero", () => {
    const f = (x: number) => -2e-7 * x ** 2 + 0.001 * x; // maximum: 1.25 at 2500
    const fit = fitCalibration("quadratic", readingsOf(f, BSA))!;
    expect(fit.inverse(1.3)).toBeNull();
    expect(fit.inverse(-0.1)).toBeNull();
  });

  it("warns when the curve turns around within the standards", () => {
    const f = (x: number) => -4e-7 * x ** 2 + 0.001 * x; // maximum at 1250
    const fit = fitCalibration("quadratic", readingsOf(f, BSA))!;
    expect(fit.warning).toBeDefined();
    expect(fit.inverse(f(500))).toBeCloseTo(500, 4);
  });

  it("needs 3 different concentrations", () => {
    expect(fitCalibration("quadratic", readingsOf((x) => x, [1, 1, 2, 2]))).toBeNull();
  });
});
