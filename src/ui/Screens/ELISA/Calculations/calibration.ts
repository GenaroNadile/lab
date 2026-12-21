import { fitFourPL, fourPL, inverseFourPL, type Reading } from "./fourPL";

/** How the calibration curve is fitted to the standards:
 *  linear: straight line, absorbance vs concentration
 *  loglog: straight line with both on a log scale (common in kit inserts)
 *  4pl:    four-parameter logistic, an S-shaped curve */
export type FitModel = "linear" | "loglog" | "4pl";

export const FIT_MODELS: { value: FitModel; label: string }[] = [
  { value: "linear", label: "Lineal" },
  { value: "loglog", label: "Log-log" },
  { value: "4pl", label: "4PL (logística de 4 parámetros)" },
];

/** Fewest different concentrations each model needs: one per parameter */
export const MIN_CONCENTRATIONS: Record<FitModel, number> = {
  linear: 2,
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
};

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

/** A concentration only makes sense when it is finite and not negative */
const validConcentration = (x: number) =>
  Number.isFinite(x) && x >= 0 ? x : null;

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
    return {
      model,
      predict: (x) => m * x + b,
      inverse: (y) => validConcentration((y - b) / m),
      r2,
      formula: "y = m·x + b",
      params: [
        { label: "m (pendiente)", value: m },
        { label: "b (ordenada al origen)", value: b },
      ],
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
