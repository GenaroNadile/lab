import type { FitModel } from "../../components/PlateAnalysis/calibration";
import type { CurveOptions } from "../../components/PlateAnalysis/types";

/** A colorimetric assay: blanks, a standard curve and samples read off it.
 *  Its id travels in the URL (?assay=bca) and decides what the calculations
 *  screen shows. */
export type Assay = {
  id: string;
  name: string;
  /** What it measures */
  analyte: string;
  /** What the standards are usually made of */
  standard: string;
  /** Where the plate is read, in nm */
  wavelength: string;
  curve: CurveOptions;
};

/** The suggested fit goes first: it is the one selected at the start */
const LINEAR_FIRST: FitModel[] = ["linear", "quadratic", "loglog", "4pl"];
const QUADRATIC_FIRST: FitModel[] = ["quadratic", "linear", "loglog", "4pl"];

export const ASSAYS: Assay[] = [
  {
    id: "bradford",
    name: "Bradford",
    analyte: "proteína total",
    standard: "BSA",
    wavelength: "595",
    curve: { fitModels: LINEAR_FIRST, units: ["µg/mL", "mg/mL"], withDilution: true },
  },
  {
    id: "bca",
    name: "BCA",
    analyte: "proteína total",
    standard: "BSA",
    wavelength: "562",
    curve: { fitModels: QUADRATIC_FIRST, units: ["µg/mL", "mg/mL"], withDilution: true },
  },
  {
    id: "lowry",
    name: "Lowry",
    analyte: "proteína total",
    standard: "BSA",
    wavelength: "750",
    curve: { fitModels: QUADRATIC_FIRST, units: ["µg/mL", "mg/mL"], withDilution: true },
  },
  {
    id: "griess",
    name: "Griess",
    analyte: "nitrito",
    standard: "nitrito de sodio",
    wavelength: "540",
    curve: { fitModels: LINEAR_FIRST, units: ["µM"], withDilution: true },
  },
  {
    id: "folin",
    name: "Folin-Ciocalteu",
    analyte: "fenoles totales",
    standard: "ácido gálico",
    wavelength: "765",
    curve: {
      fitModels: LINEAR_FIRST,
      units: ["µg/mL", "mg/mL"],
      withDilution: true,
      withPerGram: true,
    },
  },
  {
    id: "dns",
    name: "DNS",
    analyte: "azúcares reductores",
    standard: "glucosa",
    wavelength: "540",
    curve: { fitModels: LINEAR_FIRST, units: ["mg/mL", "µg/mL", "mM"], withDilution: true },
  },
  {
    id: "god-pod",
    name: "GOD-POD",
    analyte: "glucosa",
    standard: "glucosa",
    wavelength: "505",
    curve: { fitModels: LINEAR_FIRST, units: ["mg/dL", "mM"], withDilution: true },
  },
  {
    id: "malachite-green",
    name: "Verde de malaquita",
    analyte: "fosfato",
    standard: "fosfato de potasio",
    wavelength: "620–650",
    curve: { fitModels: LINEAR_FIRST, units: ["µM"], withDilution: true },
  },
  {
    id: "tbars",
    name: "TBARS",
    analyte: "peroxidación lipídica (MDA)",
    standard: "MDA",
    wavelength: "532",
    curve: { fitModels: LINEAR_FIRST, units: ["µM"], withDilution: true },
  },
];

/** The URL parameter with the assay's id */
export const ASSAY_PARAM = "assay";

export const findAssay = (id: string | null) => ASSAYS.find((a) => a.id === id);
