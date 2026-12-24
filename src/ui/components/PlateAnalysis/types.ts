import type { Plate, Well } from "../PlateTable/plate";
import type { FitModel } from "./calibration";

export type { Plate, Well };

/** What the file screen sends to the calculations screen when navigating
 *  (react-router's location.state) */
export type CalculationsState = {
  plate: Plate;
  /** Each well's concentration, from a second file; only experiments that
   *  ask for one (MTT) send it, and only when it was loaded */
  concentrations?: Plate;
};

/** Average, maximum and minimum of the blank wells ("N/A" when there are none) */
export type SummaryValues = {
  average: number | string;
  max: number | string;
  min: number | string;
};

/** A well marked as a standard, with its known concentration (null until typed) */
export type Standard = { well: Well; concentration: number | null };

/** What an experiment shows in its calibration curve and samples */
export type CurveOptions = {
  /** The curve fits offered; the first one is the default */
  fitModels?: FitModel[];
  /** Units the standards can be given in; the first one is the default.
   *  Concentrations show no unit when left out. */
  units?: string[];
  /** Shows a dilution factor field, applied to the samples' concentrations */
  withDilution?: boolean;
  /** Shows the extract's volume and the sample's mass, to give the results
   *  per gram of sample. The units must then be per mL. */
  withPerGram?: boolean;
};

/** The raw text of the fields applied to the samples' concentrations */
export type SampleInputs = { dilution: string; volume: string; mass: string };
