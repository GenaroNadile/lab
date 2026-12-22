import { twMerge } from "tailwind-merge";

const calculate = [
  "inline-block px-6 py-2 rounded-md border border-tab-border",
  "bg-tab font-semibold text-tab-text no-underline hover:bg-tab-hover",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tab-focus",
].join(" ");

const button = [
  "self-start cursor-pointer px-4 py-2 rounded-md border border-tab-border",
  "bg-tab font-medium text-tab-text hover:bg-tab-hover",
  "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-tab-focus",
].join(" ");

export const styles = {
  container: "p-2",

  /** Reader dropdown at the top, with its label beside it */
  reader: "mb-4 flex items-center gap-3 text-left",

  /** Same width for every field's label, so the dropdowns line up */
  selectLabel: "w-44 shrink-0 font-semibold text-heading",

  readerSelect: [
    "w-96 cursor-pointer px-3 py-2 rounded-md border border-tab-border",
    "bg-page text-heading",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tab-focus",
  ].join(" "),

  /** Bottom bar with the Calcular button, on the right */
  actions: "mt-6 flex justify-between",

  /** The Calcular link, styled as a button */
  calculate,

  /** Calcular before a file is loaded: faded, no hover */
  calculateDisabled: twMerge(
    calculate,
    "cursor-not-allowed opacity-50 hover:bg-tab",
  ),

  /** The file's selector on top, its plate below, full width.
   *  text-left overrides the centered text everything inherits from #root */
  picker: "flex flex-col gap-4 text-left",

  /** Plate extracted from a file (read-only): fills its column, 12 equal columns */
  plate: "w-full table-fixed border-collapse",

  /** Column numbers (1-12) and row letters (A-H) */
  plateHeader: "py-1 text-center text-sm font-semibold text-heading",

  /** Top-left cell: sets the width of the row-letter column */
  plateCorner: "w-8",

  /** One well: small text so values fit in narrow windows */
  plateWell: "h-9 truncate border border-tab-border px-1 text-center text-xs text-heading",

  /** One file slot */
  card: "flex min-w-0 flex-col gap-3 p-4 rounded-md border border-tab-border",

  /** Title with the selected file's path beside it */
  header: "flex min-w-0 items-baseline gap-3",

  title: "shrink-0 font-semibold text-heading",

  /** min-w-0 lets it shrink below its text width, so truncate can cut it.
   *  direction rtl moves the cut (and the "…") to the left, so the file name
   *  at the end stays visible; text-left keeps short paths next to the title */
  filePath:
    "min-w-0 truncate text-left text-sm text-heading opacity-70 [direction:rtl]",

  /** The label that works as the "pick a file" button. focus-within: the
   *  hidden input inside it is what gets keyboard focus */
  button,

  /** Pick-a-file button before a reader is selected: faded, no hover */
  buttonDisabled: twMerge(button, "cursor-not-allowed opacity-50 hover:bg-tab"),

  /** Which plate of the file to use, when it has several */
  readField: "flex min-w-0 items-center gap-2 text-sm text-heading",

  /** min-w-0 + truncate: long labels get cut instead of widening the card */
  readSelect: [
    "min-w-0 flex-1 truncate cursor-pointer px-2 py-1 rounded-md border border-tab-border",
    "bg-page text-heading",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tab-focus",
  ].join(" "),

  hint: "text-sm text-heading/70",

  error: "text-sm text-red-600 dark:text-red-400",

  /** File name, sheet and size */
  fileInfo: "text-sm",

  /** Scrolls when the file has more columns than fit */
  previewWrapper: "max-h-80 overflow-auto",

  preview: "border-collapse text-sm",

  previewCell:
    "max-w-40 truncate px-2 py-1 border border-tab-border text-heading",
};
