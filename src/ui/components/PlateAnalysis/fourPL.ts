/** Four-parameter logistic (4PL) calibration curve:
 *    y = d + (a - d) / (1 + (x / c)^b)
 *  a: response at concentration 0
 *  d: response at infinite concentration (the other plateau)
 *  c: inflection point, the concentration halfway between a and d (EC50)
 *  b: slope at the inflection point, kept positive: a < d gives a rising
 *     curve (direct / sandwich ELISA), a > d a falling one (competitive ELISA) */
export type FourPL = { a: number; b: number; c: number; d: number };

export type FourPLFit = FourPL & {
  /** Coefficient of determination over the fitted readings */
  r2: number;
};

export type Reading = { concentration: number; value: number };

/** Fewest different concentrations a 4PL fit needs: one per parameter */
export const MIN_FIT_CONCENTRATIONS = 4;

/** The curve's response at concentration x */
export const fourPL = ({ a, b, c, d }: FourPL, x: number) =>
  d + (a - d) / (1 + (x / c) ** b);

/** The concentration that gives response y, or null when y is not strictly
 *  between the two plateaus a and d (the curve never reaches it) */
export const inverseFourPL = (
  { a, b, c, d }: FourPL,
  y: number,
): number | null => {
  const ratio = (a - d) / (y - d) - 1;
  if (!(ratio > 0) || !Number.isFinite(ratio)) return null;
  return c * ratio ** (1 / b);
};

/** Solves A·x = g (A square) by Gaussian elimination with partial pivoting;
 *  null when A is singular */
const solve = (A: number[][], g: number[]): number[] | null => {
  const n = g.length;
  const m = A.map((row, i) => [...row, g[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    }
    if (Math.abs(m[pivot][col]) < 1e-300) return null;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    for (let r = col + 1; r < n; r++) {
      const factor = m[r][col] / m[col][col];
      for (let k = col; k <= n; k++) m[r][k] -= factor * m[col][k];
    }
  }
  const x = new Array<number>(n);
  for (let r = n - 1; r >= 0; r--) {
    let sum = m[r][n];
    for (let k = r + 1; k < n; k++) sum -= m[r][k] * x[k];
    x[r] = sum / m[r][r];
  }
  return x;
};

/** The parameters the fit searches: a, d, ln c, ln b. Searching the logs of
 *  c and b keeps them positive whatever step the solver takes. */
const toModel = ([a, d, lnC, lnB]: number[]): FourPL => ({
  a,
  b: Math.exp(lnB),
  c: Math.exp(lnC),
  d,
});

const mean = (values: number[]) =>
  values.reduce((acc, v) => acc + v, 0) / values.length;

/** Starting point: the plateaus from the lowest and highest standards, the
 *  inflection at the middle of the (positive) concentration range, slope 1 */
const initialGuess = (readings: Reading[]): number[] => {
  const xs = readings.map((r) => r.concentration);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const at = (x: number) =>
    mean(readings.filter((r) => r.concentration === x).map((r) => r.value));

  const positive = xs.filter((x) => x > 0);
  const minPositive = Math.min(...positive);
  const c = Math.sqrt(minPositive * maxX);

  return [at(minX), at(maxX), Math.log(c), 0];
};

/** Least-squares 4PL fit (Levenberg–Marquardt) of the standards' readings, one
 *  entry per well so replicates weigh in individually. null when there are
 *  fewer than MIN_FIT_CONCENTRATIONS concentrations or the fit doesn't converge
 *  to a usable curve. */
export const fitFourPL = (readings: Reading[]): FourPLFit | null => {
  const concentrations = new Set(readings.map((r) => r.concentration));
  const positive = [...concentrations].filter((x) => x > 0);
  if (concentrations.size < MIN_FIT_CONCENTRATIONS || positive.length < 2) {
    return null;
  }

  const sse = (p: number[]) => {
    const model = toModel(p);
    return readings.reduce(
      (acc, r) => acc + (r.value - fourPL(model, r.concentration)) ** 2,
      0,
    );
  };

  let p = initialGuess(readings);
  let error = sse(p);
  let lambda = 1e-3;

  for (let iteration = 0; iteration < 500 && lambda < 1e16; iteration++) {
    const model = toModel(p);
    const residuals = readings.map(
      (r) => r.value - fourPL(model, r.concentration),
    );

    // Jacobian of the model by forward differences: J[i][j] = ∂f(x_i)/∂p_j
    const J = readings.map(() => new Array<number>(p.length).fill(0));
    for (let j = 0; j < p.length; j++) {
      const h = 1e-6 * Math.max(Math.abs(p[j]), 1);
      const shifted = [...p];
      shifted[j] += h;
      const shiftedModel = toModel(shifted);
      readings.forEach((r, i) => {
        J[i][j] =
          (fourPL(shiftedModel, r.concentration) -
            fourPL(model, r.concentration)) /
          h;
      });
    }

    // Normal equations: (JᵀJ + λ·diag(JᵀJ)) δ = Jᵀr
    const JtJ = p.map((_, j) =>
      p.map((_, k) => J.reduce((acc, row) => acc + row[j] * row[k], 0)),
    );
    const Jtr = p.map((_, j) =>
      J.reduce((acc, row, i) => acc + row[j] * residuals[i], 0),
    );

    // Retry with more damping until a step lowers the error
    let improved = false;
    while (lambda < 1e16) {
      const damped = JtJ.map((row, j) =>
        row.map((v, k) => (j === k ? v + lambda * Math.max(v, 1e-12) : v)),
      );
      const step = solve(damped, Jtr);
      const candidate = step ? p.map((v, j) => v + step[j]) : null;
      const candidateError = candidate ? sse(candidate) : Infinity;

      if (
        candidate &&
        Number.isFinite(candidateError) &&
        candidateError < error
      ) {
        const gain = error - candidateError;
        p = candidate;
        error = candidateError;
        lambda = Math.max(lambda / 10, 1e-12);
        improved = true;
        if (gain <= 1e-12 * error + 1e-30) iteration = Infinity; // converged
        break;
      }
      lambda *= 10;
    }
    if (!improved) break;
  }

  const fit = toModel(p);
  if (![fit.a, fit.b, fit.c, fit.d, error].every(Number.isFinite)) return null;

  const average = mean(readings.map((r) => r.value));
  const total = readings.reduce((acc, r) => acc + (r.value - average) ** 2, 0);
  const r2 = total > 0 ? 1 - error / total : 1;

  return { ...fit, r2 };
};
