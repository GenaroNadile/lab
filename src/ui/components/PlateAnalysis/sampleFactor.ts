import type { CurveOptions, SampleInputs } from "./types";

/** A field's number, or null unless it is a finite number above 0 */
const positive = (input: string) => {
  const n = Number(input);
  return Number.isFinite(n) && n > 0 ? n : null;
};

export type SampleFactor = {
  /** What a well's concentration is multiplied by; null when a field is not
   *  valid, and then no result should be shown */
  factor: number | null;
  /** The result is per gram of sample instead of per mL */
  perGram: boolean;
};

/** From the concentration in a well to the sample's: times the dilution and,
 *  with both the extract's volume (mL) and the sample's mass (g), times
 *  volume / mass. Leaving those two empty gives the extract's concentration. */
export const sampleFactor = (
  { dilution, volume, mass }: SampleInputs,
  { withDilution, withPerGram }: Pick<CurveOptions, "withDilution" | "withPerGram">,
): SampleFactor => {
  const dilutionFactor = withDilution ? positive(dilution) : 1;
  const perGram = Boolean(withPerGram) && (volume !== "" || mass !== "");
  if (!perGram) return { factor: dilutionFactor, perGram };

  const v = positive(volume);
  const m = positive(mass);
  return {
    factor:
      dilutionFactor === null || v === null || m === null
        ? null
        : (dilutionFactor * v) / m,
    perGram,
  };
};
