import { fitFourPL, fourPL, inverseFourPL, type Reading } from "./fourPL";
import { formatNumber } from "./constants";
import { roundingError } from "./range";

/** How the calibration curve is fitted to the standards:
 *  linear: straight line, absorbance vs concentration
 *  loglog: straight line with both on a log scale (common in kit inserts)
 *  quadratic: second-degree polynomial, a line that bends (common in Bradford)
 *  4pl:    four-parameter logistic, an S-shaped curve */
export type FitModel = "linear" | "quadratic" | "loglog" | "4pl";

export const FIT_MODELS: { value: FitModel; label: string }[] = [
  { value: "linear", label: "Lineal" },
  { value: "quadratic", label: "Cuadrático" },
  { value: "loglog", label: "Log-log" },
  { value: "4pl", label: "4PL (logística de 4 parámetros)" },
];

/** Fewest different concentrations each model needs: one per parameter */
export const MIN_CONCENTRATIONS: Record<FitModel, number> = {
  linear: 2,
  quadratic: 3,
  loglog: 2,
  "4pl": 4,
};

export type CalibrationFit = {
  model: FitModel;
  /** The curve's absorbance at concentration x */
  predict: (x: number) => number;
  /** The concentration that gives absorbance y; null when the curve gives no
   *  valid (positive, finite) concentration for it */
  inverse: (y: number) => number | null;
  /** Coefficient of determination; for log-log, of the line in log scale */
  r2: number;
  /** The equation, and its parameters as shown to the user */
  formula: string;
  params: { label: string; value: number }[];
  /** The equation with the fitted numbers, naming the concentration x and the
   *  absorbance y: equation("x", "y") → "y = 0.5·x + 0.02" */
  equation: (x: string, y: string) => string;
  /** The same equation solved for the concentration x */
  solvedEquation: (x: string, y: string) => string;
  /** Something about the curve the user should know before trusting it */
  warning?: string;
};

/** A number inside an equation, with a real minus sign */
const num = (n: number) => formatNumber(n).replaceAll("-", "−");

/** A number after an operator: in parentheses when negative */
const factor = (n: number) => (n < 0 ? `(${num(n)})` : num(n));

/** A number added to what comes before it: " + 2" or " − 2" */
const plus = (n: number) => (n < 0 ? ` − ${num(-n)}` : ` + ${num(n)}`);

/** Least-squares straight line y = m·x + b, or null when every x is equal */
const linearRegression = (points: { x: number; y: number }[]) => {
  const n = points.length;
  const meanX = points.reduce((acc, p) => acc + p.x, 0) / n;
  const meanY = points.reduce((acc, p) => acc + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const { x, y } of points) {
    sxx += (x - meanX) ** 2;
    sxy += (x - meanX) * (y - meanY);
    syy += (y - meanY) ** 2;
  }
  if (sxx === 0) return null;
  const m = sxy / sxx;
  const b = meanY - m * meanX;
  const sse = points.reduce((acc, p) => acc + (p.y - (m * p.x + b)) ** 2, 0);
  return { m, b, r2: syy > 0 ? 1 - sse / syy : 1 };
};

/** Least-squares parabola y = a·x² + b·x + c. Needs 3 different x or more.
 *  Fitted on centered and scaled x with orthogonal polynomials, which keeps
 *  its precision whatever the concentrations' unit. */
const quadraticRegression = (points: { x: number; y: number }[]) => {
  const n = points.length;
  const sum = (f: (p: { x: number; y: number }) => number) =>
    points.reduce((acc, p) => acc + f(p), 0);

  const meanX = sum((p) => p.x) / n;
  const meanY = sum((p) => p.y) / n;
  const scale = Math.max(...points.map((p) => Math.abs(p.x - meanX)));
  const u = (x: number) => (x - meanX) / scale;

  // u and q(u) are orthogonal to each other and to 1, so each coefficient
  // is found on its own
  const suu = sum((p) => u(p.x) ** 2);
  const alpha = sum((p) => u(p.x) ** 3) / suu;
  const beta = suu / n;
  const q = (x: number) => u(x) ** 2 - alpha * u(x) - beta;
  const k1 = sum((p) => u(p.x) * p.y) / suu;
  const k2 = sum((p) => q(p.x) * p.y) / sum((p) => q(p.x) ** 2);

  // Back to powers of x
  const a = k2 / scale ** 2;
  const slope = (k1 - k2 * alpha) / scale;
  const b = slope - 2 * a * meanX;
  const c = a * meanX ** 2 - slope * meanX + meanY - k2 * beta;

  const sse = sum((p) => (p.y - (a * p.x ** 2 + b * p.x + c)) ** 2);
  const syy = sum((p) => (p.y - meanY) ** 2);
  return { a, b, c, r2: syy > 0 ? 1 - sse / syy : 1 };
};

/** Where a·x² + b·x + c = y, on the side of the parabola that rises
 *  (direction 1) or falls (-1). null when the parabola never reaches y. */
const inverseQuadratic = (
  { a, b, c }: { a: number; b: number; c: number },
  direction: number,
  y: number,
) => {
  const discriminant = b ** 2 - 4 * a * (c - y);
  if (discriminant < 0) return null;
  const root = direction * Math.sqrt(discriminant);
  // Two forms of the same solution: each one subtracts nearly equal numbers
  // (or divides by 0 on a straight line) where the other doesn't
  return b * direction > 0 ? (2 * (y - c)) / (b + root) : (root - b) / (2 * a);
};

/** A concentration only makes sense when it is finite and not negative */
const validConcentration = (x: number) =>
  Number.isFinite(x) && x >= 0 ? x : null;

/** 0 when x is below it only by decimal rounding, as can happen reading back
 *  the standard at 0; x otherwise. max: the highest standard */
const withoutNegativeNoise = (x: number, max: number) =>
  x < 0 && x >= -roundingError(max) ? 0 : x;

/** Readings a model can use: log-log needs concentration and absorbance > 0 */
export const usableReadings = (model: FitModel, readings: Reading[]) =>
  model === "loglog"
    ? readings.filter((r) => r.concentration > 0 && r.value > 0)
    : readings;

/** Fits the chosen model to the standards' readings (one per well, so
 *  replicates weigh in individually). null when there are too few
 *  concentrations or no usable curve. */
export const fitCalibration = (
  model: FitModel,
  allReadings: Reading[],
): CalibrationFit | null => {
  const readings = usableReadings(model, allReadings);
  const concentrations = new Set(readings.map((r) => r.concentration));
  if (concentrations.size < MIN_CONCENTRATIONS[model]) return null;

  if (model === "linear") {
    const line = linearRegression(
      readings.map((r) => ({ x: r.concentration, y: r.value })),
    );
    if (!line || line.m === 0) return null;
    const { m, b, r2 } = line;
    const max = Math.max(...concentrations);
    return {
      model,
      predict: (x) => m * x + b,
      inverse: (y) =>
        validConcentration(withoutNegativeNoise((y - b) / m, max)),
      r2,
      formula: "y = m·x + b",
      params: [
        { label: "m (pendiente)", value: m },
        { label: "b (ordenada al origen)", value: b },
      ],
      equation: (x, y) => `${y} = ${num(m)}·${x}${plus(b)}`,
      solvedEquation: (x, y) => `${x} = (${y}${plus(-b)}) / ${factor(m)}`,
    };
  }

  if (model === "quadratic") {
    const curve = quadraticRegression(
      readings.map((r) => ({ x: r.concentration, y: r.value })),
    );
    const { a, b, c, r2 } = curve;
    const min = Math.min(...concentrations);
    const max = Math.max(...concentrations);
    // A parabola gives most absorbances twice. The valid concentration is on
    // the side that follows the standards: rising or falling from first to last
    const direction = Math.sign(a * (min + max) + b);
    if (direction === 0) return null;
    const vertex = -b / (2 * a);
    return {
      model,
      predict: (x) => a * x ** 2 + b * x + c,
      inverse: (y) => {
        const x = inverseQuadratic(curve, direction, y);
        return x === null
          ? null
          : validConcentration(withoutNegativeNoise(x, max));
      },
      r2,
      formula: "y = a·x² + b·x + c",
      params: [
        { label: "a (curvatura)", value: a },
        { label: "b (pendiente inicial)", value: b },
        { label: "c (ordenada al origen)", value: c },
      ],
      equation: (x, y) => `${y} = ${num(a)}·${x}²${plus(b)}·${x}${plus(c)}`,
      // The same two forms as inverseQuadratic, for the same reason
      solvedEquation: (x, y) => {
        const root = `√(${factor(b)}² − 4·${factor(a)}·(${num(c)} − ${y}))`;
        const sign = direction > 0 ? "+" : "−";
        return b * direction > 0
          ? `${x} = 2·(${y}${plus(-c)}) / (${num(b)} ${sign} ${root})`
          : `${x} = (${num(-b)} ${sign} ${root}) / (2·${factor(a)})`;
      },
      warning:
        vertex > min && vertex < max
          ? "La parábola cambia de sentido dentro del rango de los estándares: cerca de ese punto las concentraciones no son confiables. Revisá los estándares o probá otro ajuste."
          : undefined,
    };
  }

  if (model === "loglog") {
    const line = linearRegression(
      readings.map((r) => ({ x: Math.log10(r.concentration), y: Math.log10(r.value) })),
    );
    if (!line || line.m === 0) return null;
    const { m, b, r2 } = line;
    return {
      model,
      predict: (x) => 10 ** (m * Math.log10(x) + b),
      inverse: (y) =>
        y > 0 ? validConcentration(10 ** ((Math.log10(y) - b) / m)) : null,
      r2,
      formula: "log₁₀ y = m·log₁₀ x + b",
      params: [
        { label: "m (pendiente)", value: m },
        { label: "b (ordenada al origen)", value: b },
      ],
      equation: (x, y) => `log₁₀ ${y} = ${num(m)}·log₁₀ ${x}${plus(b)}`,
      solvedEquation: (x, y) =>
        `${x} = 10^((log₁₀ ${y}${plus(-b)}) / ${factor(m)})`,
    };
  }

  const fit = fitFourPL(readings);
  if (!fit) return null;
  return {
    model,
    predict: (x) => fourPL(fit, x),
    inverse: (y) => {
      const x = inverseFourPL(fit, y);
      return x === null ? null : validConcentration(x);
    },
    r2: fit.r2,
    formula: "y = d + (a − d) / (1 + (x / c)^b)",
    params: [
      { label: "a (respuesta a concentración 0)", value: fit.a },
      { label: "b (pendiente)", value: fit.b },
      { label: "c (punto de inflexión)", value: fit.c },
      { label: "d (meseta superior)", value: fit.d },
    ],
    equation: (x, y) =>
      `${y} = ${num(fit.d)} + (${num(fit.a)}${plus(-fit.d)}) / (1 + (${x} / ${num(fit.c)})^${factor(fit.b)})`,
    solvedEquation: (x, y) =>
      `${x} = ${num(fit.c)}·((${num(fit.a)}${plus(-fit.d)}) / (${y}${plus(-fit.d)}) − 1)^(1 / ${factor(fit.b)})`,
  };
};

/** Points along the fitted curve to draw it, from `from` to `to`: spaced
 *  evenly in log scale when log is true (from must then be > 0) */
export const sampleCurve = (
  fit: CalibrationFit,
  from: number,
  to: number,
  log: boolean,
  count = 200,
) => {
  const xs = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    return log
      ? 10 ** (Math.log10(from) + t * (Math.log10(to) - Math.log10(from)))
      : from + t * (to - from);
  });
  return { x: xs, y: xs.map(fit.predict) };
};
