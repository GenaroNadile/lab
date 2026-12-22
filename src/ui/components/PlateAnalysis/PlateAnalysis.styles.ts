import { twMerge } from "tailwind-merge";
import { styles as plateStyles } from "../PlateTable/PlateTable.styles";

export const styles = {
  /** Space around the plate (a table can't take padding with border-collapse) */
  container: "p-2",

  /** Shared with PlateTable, so the other tables here match it */
  plate: plateStyles.plate,
  header: plateStyles.header,
  corner: plateStyles.corner,
  well: plateStyles.well,
  wellInput: plateStyles.wellInput,

  /** Blanks summary below the plate. text-left overrides the centered text
   *  everything inherits from #root */
  blanks: "mt-6 text-left",

  /** Standard curve section below the blanks summary */
  standards: "mt-6 mb-8 text-left",

  /** Row of options above the curve: fit type and log scale */
  chartOptions: "mt-4 mb-1 flex flex-wrap items-center gap-x-6 gap-y-2",

  /** One option: its control next to its text */
  chartOption: "flex items-center gap-2 text-sm text-heading",

  /** Fit type dropdown */
  fitSelect:
    "rounded border border-tab-border bg-page px-2 py-1 text-sm text-heading outline-none focus:border-tab-focus",

  /** Subheadings and messages in the calibration curve section */
  curveHint: "mt-4",

  /** Calculator below the curve, set apart by a line */
  calculator: "mt-6 pt-4 border-t border-tab-border",

  /** One calculator line: label, input, arrow, result and any warning */
  calculatorRow: "mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-heading",

  calculatorInput: [
    "w-32 rounded border border-tab-border bg-page px-2 py-1 text-right text-heading",
    "outline-none focus:border-tab-focus",
    "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
    "[&::-webkit-outer-spin-button]:appearance-none",
  ].join(" "),

  calculatorResult: "font-semibold",

  /** Out of range or no result: amber, like the samples plate */
  calculatorWarning: "rounded px-2 py-0.5 bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",

  /** Warning about the fitted curve: amber, on its own line */
  fitWarning: "mt-3 rounded px-3 py-2 text-sm bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",

  /** Small explanatory text: the 4PL formula, the samples legend */
  legend: "mt-1 text-sm text-heading/70",

  /** A sample's interpolated concentration (read-only, same size as an input well) */
  resultWell: twMerge(plateStyles.well, "h-11 text-center text-sm text-heading"),

  /** A concentration outside the standards' range, or none: amber */
  outOfRangeWell: twMerge(
    plateStyles.well,
    "h-11 text-center text-sm bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  ),

  /** Promedio / Máximo / Mínimo table in the blanks summary (also the standards table) */
  summaryTable: "w-full mt-2 border-collapse ",

  /** Its column titles: tinted like the tabs */
  summaryHeader:
    "min-w-28 px-3 py-1.5 border border-tab-border bg-tab font-semibold text-tab-text",

  /** Its values */
  summaryCell: "px-3 py-1.5 border border-tab-border text-heading",

  /** Right-click menu, opened at the mouse position (left/top set inline) */
  menu: "fixed z-50 min-w-44 py-1 rounded-md border border-tab-border bg-page shadow-lg",

  menuItem: [
    "block w-full px-3 py-1.5 text-left text-sm text-heading",
    "outline-none hover:bg-tab focus:bg-tab",
  ].join(" "),
};
