import type { Reading } from "./fourPL";
import type { Plate, Standard } from "./types";

/** One point of the calibration curve: the replicates of one concentration */
export type CurvePoint = {
  concentration: number;
  /** Average of the replicates, blanks average already subtracted */
  mean: number;
  /** Sample standard deviation of the replicates; 0 with a single well */
  sd: number;
  replicates: number;
};

/** Every standard well with both a concentration and a value, blanks average
 *  subtracted: one reading per well, what the 4PL fit uses */
export const standardReadings = (
  standards: Standard[],
  plate: Plate,
  blanksAverage: number,
): Reading[] =>
  standards.flatMap(({ well, concentration }) => {
    const value = plate[well.row][well.col];
    return concentration === null || value === null
      ? []
      : [{ concentration, value: value - blanksAverage }];
  });

/** The calibration curve's points, by ascending concentration. Readings with
 *  the same concentration are replicates and become one point. */
export const standardCurvePoints = (readings: Reading[]): CurvePoint[] => {
  const byConcentration = new Map<number, number[]>();

  for (const { concentration, value } of readings) {
    const values = byConcentration.get(concentration) ?? [];
    values.push(value);
    byConcentration.set(concentration, values);
  }

  return [...byConcentration]
    .map(([concentration, values]) => {
      const n = values.length;
      const mean = values.reduce((acc, v) => acc + v, 0) / n;
      const sd =
        n > 1
          ? Math.sqrt(values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1))
          : 0;
      return { concentration, mean, sd, replicates: n };
    })
    .sort((a, b) => a.concentration - b.concentration);
};
