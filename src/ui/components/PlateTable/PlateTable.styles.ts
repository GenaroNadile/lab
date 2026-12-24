import { twMerge } from "tailwind-merge";

const header = "px-2 py-1 font-semibold text-heading";
const well = "border border-tab-border p-0";

export const styles = {
  /** The 96-well plate, full width. table-fixed splits the width evenly
   *  between the 12 columns instead of sizing them by content. */
  plate: "w-full table-fixed border-collapse",

  /** Column numbers (1-12) and row letters (A-H) */
  header,

  /** A column number that opens the column's right-click menu */
  columnHeader: twMerge(header, "cursor-context-menu select-none hover:bg-tab/40"),

  /** Top-left cell: a header whose width sets the row-letter column's width */
  corner: twMerge(header, "w-10"),

  /** One well: just the border, the input fills it */
  well,

  /** A well marked as blank: grey, in light and dark mode */
  blankWell: twMerge(well, "bg-zinc-200 dark:bg-zinc-700"),

  /** The input inside a well: fills the cell (width from the table, fixed
   *  height), no box of its own, and no number spinner arrows */
  wellInput: [
    "block w-full h-11 min-w-0 bg-transparent text-center text-sm text-heading",
    "outline-none focus:bg-tab/50",
    "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
    "[&::-webkit-outer-spin-button]:appearance-none",
  ].join(" "),

  /** A well marked as a standard: tinted with the open tab's color */
  standardWell: twMerge(well, "bg-tab/60 dark:bg-tab/25"),

  /** A well marked as a control: green, in light and dark mode */
  controlWell: twMerge(well, "bg-emerald-200 dark:bg-emerald-800/50"),

  /** A well filled with PBS: yellow, in light and dark mode */
  pbsWell: twMerge(well, "bg-yellow-200 dark:bg-yellow-800/50"),
};
