import { positiveNumber } from "../PlateTable/plate";
import type { CurveOptions, SampleInputs } from "./types";

export type SampleFactor = {
  /** What a well's concentration is multiplied by; null when a field is not
   *  valid, and then no result should be shown */
  factor: number | null;
  /** The result is per gram of sample instead of per mL */
  perGram: boolean;
};

/** From the concentration in a well to the sample's: times the dilution and,
 *  with both the extract's volume (mL) and the sample's mass (g), times
 *  volume / mass. Leaving those two empty gives the extract's concentration.
 *  A well's own dilution replaces the general one, also in experiments
 *  without that field. */
export const sampleFactor = (
  { dilution, volume, mass }: SampleInputs,
  { withDilution, withPerGram }: Pick<CurveOptions, "withDilution" | "withPerGram">,
  wellDilution: number | null = null,
): SampleFactor => {
  const dilutionFactor =
    wellDilution ?? (withDilution ? positiveNumber(dilution) : 1);
  const perGram = Boolean(withPerGram) && (volume !== "" || mass !== "");
  if (!perGram) return { factor: dilutionFactor, perGram };

  const v = positiveNumber(volume);
  const m = positiveNumber(mass);
  return {
    factor:
      dilutionFactor === null || v === null || m === null
        ? null
        : (dilutionFactor * v) / m,
    perGram,
  };
};
