import { describe, expect, it } from "vitest";
import {
  fitCalibration,
  FIT_MODELS,
  haveSameAbsorbance,
  sampleCurve,
  usableReadings,
  type FitModel,
} from "./calibration";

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

/** Pairs of [concentration, absorbance], one per well */
const wells = (pairs: [number, number][]) =>
  pairs.map(([concentration, value]) => ({ concentration, value }));

const paramsOf = (fit: { params: { value: number }[] }) =>
  fit.params.map((p) => p.value);

/** Within 0.01% of the expected value */
const expectClose = (actual: number, expected: number) =>
  expect(Math.abs(actual / expected - 1)).toBeLessThan(1e-4);

const rising4pl = (x: number) => 2.5 - 2.4 / (1 + (x / 500) ** 1.3);
const falling4pl = (x: number) => 0.1 + 2.4 / (1 + (x / 500) ** 1.3);

describe("fitCalibration: absorbance to concentration and back", () => {
  const curves: [string, FitModel, (x: number) => number][] = [
    ["rising line", "linear", (x) => 0.001 * x + 0.05],
    ["falling line", "linear", (x) => 2.5 - 0.001 * x],
    ["rising log-log", "loglog", (x) => 0.002 * x ** 0.9],
    ["falling log-log", "loglog", (x) => 50 * x ** -0.7],
    ["rising 4PL", "4pl", rising4pl],
    ["falling 4PL", "4pl", falling4pl],
  ];
  it.each(curves)("%s", (_, model, f) => {
    // Log-log can't use the standard at 0
    const standards = model === "loglog" ? BSA.slice(1) : BSA;
    const fit = fitCalibration(model, readingsOf(f, standards))!;
    expect(fit.r2).toBeCloseTo(1, 9);
    // Concentrations between the standards, not the standards themselves
    for (const x of [150, 400, 900, 1800]) {
      expectClose(fit.inverse(f(x))!, x);
      expectClose(fit.predict(x), f(x));
    }
  });
});

describe("fitCalibration: noisy replicates against SciPy 1.18.1", () => {
  // Expected values from scipy.optimize.curve_fit (4PL) and
  // scipy.stats.linregress (linear, and log-log on log10 of both)
  const CONCENTRATIONS = [0, 15.6, 31.2, 62.5, 125, 250, 500, 1000];
  const duplicates = (values: number[]) =>
    values.map((value, i) => ({
      concentration: CONCENTRATIONS[Math.floor(i / 2)],
      value,
    }));

  it("fits a rising 4PL", () => {
    const fit = fitCalibration(
      "4pl",
      duplicates([
        0.051, 0.057, 0.118, 0.109, 0.176, 0.189, 0.312, 0.298, 0.561, 0.588,
        0.985, 0.942, 1.498, 1.561, 2.012, 1.948,
      ]),
    )!;
    const [a, b, c, d] = paramsOf(fit);
    expectClose(a, 0.0616364);
    expectClose(b, 1.2042788);
    expectClose(c, 403.88662);
    expectClose(d, 2.6318626);
    expect(fit.r2).toBeCloseTo(0.9989241, 6);
  });

  it("fits a falling 4PL (competitive ELISA)", () => {
    const fit = fitCalibration(
      "4pl",
      duplicates([
        2.113, 2.061, 1.874, 1.921, 1.702, 1.655, 1.377, 1.421, 0.958, 0.991,
        0.571, 0.602, 0.322, 0.301, 0.188, 0.179,
      ]),
    )!;
    const [a, b, c, d] = paramsOf(fit);
    expectClose(a, 2.0828398);
    expectClose(b, 1.1820059);
    expectClose(c, 108.31271);
    expectClose(d, 0.0351354);
    expect(fit.r2).toBeCloseTo(0.9989301, 6);
  });

  it("fits a line", () => {
    const fit = fitCalibration(
      "linear",
      wells([
        [0, 0.05],
        [0, 0.07],
        [2, 0.21],
        [2, 0.25],
        [4, 0.44],
        [4, 0.39],
        [8, 0.83],
        [8, 0.88],
      ]),
    )!;
    const [m, b] = paramsOf(fit);
    expect(m).toBeCloseTo(0.1, 9);
    expect(b).toBeCloseTo(0.04, 9);
    expect(fit.r2).toBeCloseTo(0.9912206174, 9);
  });

  it("fits a log-log line, with its R² in log scale", () => {
    const fit = fitCalibration(
      "loglog",
      wells([
        [1, 0.021],
        [1, 0.024],
        [3, 0.06],
        [3, 0.055],
        [10, 0.17],
        [10, 0.19],
        [30, 0.47],
        [30, 0.44],
      ]),
    )!;
    const [m, b] = paramsOf(fit);
    expect(m).toBeCloseTo(0.8915252765, 9);
    expect(b).toBeCloseTo(-1.6527332759, 9);
    expect(fit.r2).toBeCloseTo(0.9974735939, 9);
  });
});

describe("fitCalibration: absorbances without a valid concentration", () => {
  it("linear: gives none when it would be negative", () => {
    const rising = fitCalibration("linear", readingsOf((x) => 0.5 * x + 1, [0, 2, 4]))!;
    expect(rising.inverse(0.9)).toBeNull();
    expect(rising.inverse(1)).toBe(0);
    const falling = fitCalibration("linear", readingsOf((x) => 3 - 0.5 * x, [0, 2, 4]))!;
    expect(falling.inverse(3.1)).toBeNull();
  });

  it("log-log: gives none for 0 or below", () => {
    const fit = fitCalibration("loglog", readingsOf((x) => 0.1 * x, [1, 2, 4]))!;
    expect(fit.inverse(0)).toBeNull();
    expect(fit.inverse(-0.1)).toBeNull();
  });

  it.each([
    ["rising", rising4pl],
    ["falling", falling4pl],
  ])("4PL, %s: gives none beyond its plateaus, 0.1 and 2.5", (_, f) => {
    const fit = fitCalibration("4pl", readingsOf(f, BSA))!;
    for (const y of [-0.5, 0.05, 2.55, 5]) expect(fit.inverse(y)).toBeNull();
    // Just inside them there is one
    for (const y of [0.15, 2.45]) expect(fit.inverse(y)).toBeGreaterThan(0);
  });
});

describe("fitCalibration: standards that give no curve", () => {
  const models = FIT_MODELS.map(({ value }) => value);

  it.each(models)("%s: the same absorbance in all of them", (model) => {
    for (const y of [0.1, 0.3, 1])
      expect(fitCalibration(model, readingsOf(() => y, BSA))).toBeNull();
  });

  const tooFew: [FitModel, number[], number[]][] = [
    ["linear", [5, 5], [5, 10]],
    // The standard at 0 doesn't count
    ["loglog", [0, 5, 5], [0, 5, 10]],
    ["4pl", [0, 250, 1000, 1000], [0, 250, 1000, 2000]],
  ];
  it.each(tooFew)("%s: too few concentrations", (model, few, enough) => {
    expect(fitCalibration(model, readingsOf(rising4pl, few))).toBeNull();
    expect(fitCalibration(model, readingsOf(rising4pl, enough))).not.toBeNull();
  });

  it("no standards at all", () => {
    for (const model of models) expect(fitCalibration(model, [])).toBeNull();
  });
});

describe("haveSameAbsorbance", () => {
  it("is true only when no standard reads differently", () => {
    const same = readingsOf(() => 0.3, BSA);
    expect(haveSameAbsorbance(same)).toBe(true);
    expect(
      haveSameAbsorbance([...same, { concentration: 2000, value: 0.301 }]),
    ).toBe(false);
  });
});

describe("usableReadings", () => {
  const readings = wells([
    [0, 0.1],
    [1, 0],
    [2, -0.02],
    [3, 0.3],
    [6, 0.6],
  ]);

  it("leaves out of log-log the standards without a logarithm", () => {
    expect(usableReadings("loglog", readings)).toEqual(readings.slice(3));
    // And the curve is fitted to the others: y = 0.1·x
    const fit = fitCalibration("loglog", readings)!;
    expect(fit.inverse(0.45)).toBeCloseTo(4.5, 9);
  });

  it("keeps them all in the other models", () => {
    for (const model of ["linear", "quadratic", "4pl"] as const)
      expect(usableReadings(model, readings)).toEqual(readings);
  });
});

describe("sampleCurve", () => {
  const fit = fitCalibration("linear", readingsOf((x) => 2 * x, [0, 50, 100]))!;

  it("spaces the points evenly from one end to the other", () => {
    const { x, y } = sampleCurve(fit, 0, 100, false, 5);
    expect(x).toEqual([0, 25, 50, 75, 100]);
    y.forEach((value, i) => expect(value).toBeCloseTo(2 * x[i], 9));
  });

  it("spaces them evenly in log scale on a log axis", () => {
    const { x } = sampleCurve(fit, 1, 1000, true, 4);
    [1, 10, 100, 1000].forEach((value, i) =>
      expect(x[i]).toBeCloseTo(value, 9),
    );
  });
});
