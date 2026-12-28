import { describe, expect, it } from "vitest";
import { fitCalibration, type FitModel } from "./calibration";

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
    for (const x of [10, 400, 1200, 1900])
      expect(fit.inverse(f(x))).toBeCloseTo(x, 4);
  });

  it("is the least-squares solution with noisy replicates", () => {
    // Solved by hand: means 1, 2, 5 at x = 0, 1, 2 give y = x² + 1
    const values = [
      [0, 0.9],
      [0, 1.1],
      [1, 1.8],
      [1, 2.2],
      [2, 4.7],
      [2, 5.3],
    ];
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
      for (const x of [100, 900, 1800])
        expect(fit.inverse(f(x))).toBeCloseTo(x, 3);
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
    expect(
      fitCalibration(
        "quadratic",
        readingsOf((x) => x, [1, 1, 2, 2]),
      ),
    ).toBeNull();
  });
});

describe("fitCalibration: equations", () => {
  /** Works out the right-hand side of a shown equation, as a user would */
  const evaluate = (equation: string, values: Record<string, number>) => {
    const js = equation
      .slice(equation.indexOf("=") + 1)
      .replace(/log₁₀ (\w+)/g, "Math.log10($1)")
      .replaceAll("√", "Math.sqrt")
      .replaceAll("²", "**2")
      .replaceAll("^", "**")
      .replaceAll("·", "*")
      .replaceAll("−", "-");
    return new Function(...Object.keys(values), `return ${js}`)(
      ...Object.values(values),
    ) as number;
  };

  it("writes the line with its numbers and signs, and solved for x", () => {
    const rising = fitCalibration(
      "linear",
      readingsOf((x) => 0.5 * x - 2, [0, 4, 8]),
    )!;
    expect(rising.equation("x", "y")).toBe("y = 0.5·x − 2");
    expect(rising.equation("CONC", "ABS")).toBe("ABS = 0.5·CONC − 2");
    expect(rising.solvedEquation("CONC", "ABS")).toBe("CONC = (ABS + 2) / 0.5");

    const falling = fitCalibration(
      "linear",
      readingsOf((x) => 2 - 0.5 * x, [0, 1, 2]),
    )!;
    expect(falling.solvedEquation("CONC", "ABS")).toBe(
      "CONC = (ABS − 2) / (−0.5)",
    );
  });

  const cases: [string, FitModel, (x: number) => number][] = [
    [
      "rising quadratic",
      "quadratic",
      (x) => -1.5e-7 * x ** 2 + 0.001 * x + 0.02,
    ],
    ["falling quadratic", "quadratic", (x) => 2 - 0.0012 * x + 2e-7 * x ** 2],
    [
      "quadratic that dips first",
      "quadratic",
      (x) => 3e-7 * x ** 2 - 0.0001 * x + 0.1,
    ],
    ["log-log", "loglog", (x) => 0.002 * x ** 0.9],
    ["rising 4PL", "4pl", (x) => 2.5 - 2.4 / (1 + (x / 500) ** 1.3)],
    ["falling 4PL", "4pl", (x) => 0.1 + 2.4 / (1 + (x / 500) ** 1.3)],
  ];
  it.each(cases)("shows equations that work both ways: %s", (_, model, f) => {
    const fit = fitCalibration(model, readingsOf(f, BSA))!;
    for (const x of [400, 900, 1800]) {
      const y = f(x);
      // Within 1%: the numbers shown are rounded to 4 digits
      expect(
        evaluate(fit.equation("CONC", "ABS").replace("log₁₀ ABS", "ABS"), {
          CONC: x,
        }),
      ).toBeCloseTo(model === "loglog" ? Math.log10(y) : y, 2);
      const solved = evaluate(fit.solvedEquation("CONC", "ABS"), { ABS: y });
      expect(Math.abs(solved / x - 1)).toBeLessThan(0.01);
    }
  });
});
