import { twMerge } from "tailwind-merge";

const header = "px-2 py-1 font-semibold text-heading";
const well = "relative border border-tab-border p-0";
const dot = [
  "inline-flex size-7 items-center justify-center rounded-full border-2",
  "border-tab-border bg-tab/40 align-middle",
  "not-aria-disabled:cursor-pointer not-aria-disabled:hover:bg-tab",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tab-focus",
].join(" ");
const wellInput = [
  "block w-full h-11 min-w-0 bg-transparent text-center text-sm text-heading",
  "outline-none focus:bg-tab/50",
  "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
  "[&::-webkit-outer-spin-button]:appearance-none",
].join(" ");
const headerButton = [
  "w-full rounded px-1 py-1 font-semibold text-heading",
  "enabled:cursor-pointer enabled:bg-tab/60 enabled:hover:bg-tab",
  "focus-visible:outline-2 focus-visible:outline-tab-focus",
].join(" ");
const labelItem = [
  "block w-full truncate py-1 pl-3 pr-9 text-left text-sm text-heading",
  "outline-none hover:bg-tab/40 focus-visible:bg-tab/40",
].join(" ");

export const styles = {
  /** The 96-well plate, full width. table-fixed splits the width evenly
   *  between the 12 columns instead of sizing them by content. */
  plate: "w-full table-fixed border-collapse",

  /** Column numbers (1-12) and row letters (A-H) */
  header,

  /** A column number or row letter that opens its right-click menu */
  menuHeader: twMerge(
    header,
    "cursor-context-menu select-none hover:bg-tab/40",
  ),

  /** A header that holds a button filling its cell, and the button */
  buttonHeader: "p-0.5",
  headerButton,

  /** Top-left cell: a header whose width sets the row-letter column's width.
   *  px-1 leaves room inside it for the 32px menu button. Never hidden:
   *  without it, every column number moves one place to the left */
  corner: twMerge(header, "w-10 px-1"),

  /** One well: just the border, the input fills it */
  well,

  /** A well marked as blank: grey, in light and dark mode */
  blankWell: twMerge(well, "bg-zinc-200 dark:bg-zinc-700"),

  /** The input inside a well: fills the cell (width from the table, fixed
   *  height), no box of its own, and no number spinner arrows */
  wellInput,

  /** Text before a well's input that says what it holds: "1:" or "C" */
  wellPrefix: [
    "pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2",
    "text-xs text-zinc-600 dark:text-zinc-400",
  ].join(" "),

  /** An input whose text can't be saved: red */
  invalidWellInput: "text-red-700 bg-red-100 focus:bg-red-100 dark:text-red-300 dark:bg-red-900/40 dark:focus:bg-red-900/40",

  /** Input of a well with a label: its number moved down, clear of the label */
  labeledWellInput: twMerge(wellInput, "pt-3"),

  /** A well's label and tag, small along the top of the well, over the input.
   *  One line; clicks go through to the input */
  wellTag: [
    "pointer-events-none absolute inset-x-0 top-0.5 flex justify-center gap-1 px-1",
    "text-[12px] leading-tight text-zinc-600 dark:text-zinc-400",
  ].join(" "),

  /** The label: cut with "…" when too long */
  wellTagLabel: "min-w-0 truncate underline",

  /** The dilution or concentration: always whole */
  wellTagValue: "shrink-0",

  /** A well marked as a standard: tinted with the open tab's color */
  standardWell: twMerge(well, "bg-tab/60 dark:bg-tab/25"),

  /** A well marked as a control: green, in light and dark mode */
  controlWell: twMerge(well, "bg-emerald-200 dark:bg-emerald-800/50"),

  /** A well filled with PBS: yellow, in light and dark mode */
  pbsWell: twMerge(well, "bg-yellow-200 dark:bg-yellow-800/50"),

  /** Button in the plate's top-left corner, that opens the plate's menu:
   *  round, with a blue border, tinted on hover */
  cornerButton: [
    "print:hidden inline-flex size-8 items-center justify-center rounded-full border-2",
    "border-tab-focus align-middle",
    "text-tab-focus hover:bg-tab/40",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tab-focus",
  ].join(" "),

  cornerButtonIcon: "size-4 bg-current",

  /** The dots view of the plate, inside the modal */
  dots: "border-separate border-spacing-1.5",

  /** Column numbers and row letters of the dots view */
  dotsHeader: "px-1 text-center text-sm font-semibold text-heading",

  dotCell: "p-0 text-center",

  /** The dots and, to their right, the labels list. Stretched to the same
   *  height, which the table sets */
  /** Help text at the top of the dots view: grey, in light and dark mode.
   *  w-0 min-w-full: as wide as the dots and the list, and wraps, instead of
   *  making the modal wider to fit on one line. -mt-2: closer to the title
   *  than the modal's usual gap below it */
  dotsHint:
    "mb-2 w-0 min-w-full text-center text-sm text-zinc-500 dark:text-zinc-400",

  dotsLayout: "flex items-stretch gap-4",

  /** Column for the labels: relative, so the list can fill it without adding
   *  to its height (an absolute list doesn't size its parent) */
  labelsSection: "relative w-48 shrink-0 rounded border border-tab-border",

  /** Fills the column and scrolls once the labels don't fit */
  labelsList: "absolute inset-0 overflow-y-auto",

  /** One label in the list: a button the width of the list */
  labelItem,

  /** One row of the labels list: the label and, on hover, its delete button.
   *  group: the button shows while the row is hovered */
  labelRow: "group relative",

  /** Pastel red round trash button at the right of a label. Hidden until the row is
   *  hovered, or the button has keyboard focus */
  deleteLabelButton: [
    "absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 items-center",
    "justify-center rounded-full opacity-0",
    "bg-red-200 text-red-700 hover:bg-red-300",
    "dark:bg-red-900/50 dark:text-red-300 dark:hover:bg-red-900/80",
    "group-hover:opacity-100 focus-visible:opacity-100",
    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-400",
  ].join(" "),

  deleteLabelIcon: "size-3.5 bg-current",

  /** The selected label: the open tab's color */
  selectedLabelItem: twMerge(
    labelItem,
    "bg-tab font-semibold text-tab-text hover:bg-tab-hover",
  ),

  /** Input and button below the hint, to add a new label */
  newLabel: "flex items-center gap-3 my-2",

  newLabelInput: [
    "min-w-0 flex-1 rounded border border-tab-border bg-page px-2 py-1 text-sm",
    "text-heading outline-none focus:border-tab-focus",
  ].join(" "),

  /** Faded and without hover while disabled (the input is empty) */
  newLabelButton: [
    "rounded-md border border-tab-border bg-tab px-3 py-1 text-sm font-semibold",
    "text-tab-text hover:bg-tab-hover",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tab-focus",
    "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-tab",
  ].join(" "),

  /** One well, as a dot: a button that gives the well the selected label.
   *  aria-disabled (no hover) while no label is selected */
  dot,

  /** Icon in a well with a label: a darker blue than the dot's border */
  tagIcon: "size-4 bg-current text-tab-focus",

  /** Icon in a well with the selected label: white, over the blue fill */
  checkIcon: "size-4 bg-current text-white",

  /** A well with the selected label: filled with the focus blue */
  selectedDot: twMerge(
    dot,
    "border-tab-focus bg-tab-focus not-aria-disabled:hover:bg-tab-focus",
  ),
};
