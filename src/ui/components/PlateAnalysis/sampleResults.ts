import { COLUMNS, ROWS, type LabelsPlate } from "../PlateTable/plate";
import type { CalibrationFit } from "./calibration";
import { mean, sampleSd } from "./stats";
import type { Plate, Well } from "./types";

/** What the samples' concentrations are calculated from */
export type SampleContext = {
  plate: Plate;
  /** Wells holding samples: not blanks or standards */
  isSample: (well: Well) => boolean;
  /** Each sample's own dilution, null where it has none */
  dilutions: Plate;
  /** The dilution of the wells without their own; null when it is not valid */
  generalDilution: number | null;
  /** What a well's concentration is multiplied by, from its own dilution;
   *  null when there is no valid factor */
  factorOf: (wellDilution: number | null) => number | null;
  blanksAverage: number;
  fit: Pick<CalibrationFit, "inverse">;
  /** Lowest and highest standard concentration: the calibrated range */
  range: { min: number; max: number };
};

/** A well's concentration, already corrected for its dilution:
 *  empty: nothing to calculate (not a sample, no value or no valid factor)
 *  invalid: the curve gives no concentration for its absorbance
 *  extrapolated: outside the standards' range */
export type WellResult =
  | { status: "empty" | "invalid" }
  | { status: "ok" | "extrapolated"; concentration: number };

export const wellResult = (
  {
    plate,
    isSample,
    dilutions,
    factorOf,
    blanksAverage,
    fit,
    range,
  }: SampleContext,
  well: Well,
): WellResult => {
  const value = plate[well.row][well.col];
  const factor = factorOf(dilutions[well.row][well.col]);
  // No valid factor: better no concentration than an uncorrected one
  if (!isSample(well) || value === null || factor === null) {
    return { status: "empty" };
  }
  const concentration = fit.inverse(value - blanksAverage);
  if (concentration === null) return { status: "invalid" };
  // The curve only knows what is in the well: the range is checked before
  // correcting for the dilution
  const isInRange = concentration >= range.min && concentration <= range.max;
  return {
    status: isInRange ? "ok" : "extrapolated",
    concentration: concentration * factor,
  };
};

/** The replicates of a sample: wells with the same label and dilution */
export type SampleGroup = {
  label: string;
  /** Their own dilution or the general one; null when that is not valid */
  dilution: number | null;
  wells: Well[];
  /** Wells with a concentration: the ones averaged */
  n: number;
  /** Average absorbance − blanks of every well with a value */
  meanAbsorbance: number | null;
  /** Average of the wells' concentrations, corrected for the dilution */
  meanConcentration: number | null;
  /** null with fewer than two concentrations */
  sd: number | null;
  /** sd as a percentage of the mean */
  cv: number | null;
  /** Some well is outside the standards' range or has no valid concentration */
  outOfRange: boolean;
};

/** The labeled samples' replicates. Samples go in the order the plate is
 *  read, down each column; a sample's dilutions together, from lowest. */
export const sampleGroups = (
  context: SampleContext,
  labels: LabelsPlate,
): SampleGroup[] => {
  const { plate, isSample, dilutions, generalDilution, blanksAverage } = context;
  const groups = new Map<
    string,
    Pick<SampleGroup, "label" | "dilution" | "wells">
  >();
  const order: string[] = [];

  COLUMNS.forEach((_, col) =>
    ROWS.forEach((_, row) => {
      const label = labels[row][col];
      if (label === null || !isSample({ row, col })) return;
      if (!order.includes(label)) order.push(label);
      const dilution = dilutions[row][col] ?? generalDilution;
      const key = JSON.stringify([label, dilution]);
      const group = groups.get(key) ?? { label, dilution, wells: [] };
      group.wells.push({ row, col });
      groups.set(key, group);
    }),
  );

  return [...groups.values()]
    .sort(
      (a, b) =>
        order.indexOf(a.label) - order.indexOf(b.label) ||
        (a.dilution ?? 0) - (b.dilution ?? 0),
    )
    .map((group) => {
      const absorbances = group.wells.flatMap(({ row, col }) => {
        const value = plate[row][col];
        return value === null ? [] : [value - blanksAverage];
      });
      const results = group.wells.map((well) => wellResult(context, well));
      const concentrations = results.flatMap((r) =>
        "concentration" in r ? [r.concentration] : [],
      );
      const average = concentrations.length > 0 ? mean(concentrations) : null;
      const sd = sampleSd(concentrations);
      return {
        ...group,
        n: concentrations.length,
        meanAbsorbance: absorbances.length > 0 ? mean(absorbances) : null,
        meanConcentration: average,
        sd,
        cv: sd === null || !average ? null : (sd / average) * 100,
        outOfRange: results.some(
          ({ status }) => status === "extrapolated" || status === "invalid",
        ),
      };
    });
};
