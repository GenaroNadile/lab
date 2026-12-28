import { styles as plateStyles } from "../PlateTable/PlateTable.styles";

export const styles = {
  /** The dilutions modal: wide enough for the values in 12 columns */
  dilutionsModal: "w-[60rem] max-w-[90vw]",

  /** Text at the top of the dilutions modal */
  hint: "mb-3 text-sm text-zinc-500 dark:text-zinc-400",

  /** Row with the factor to apply and the button that clears them all */
  fill: "mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-heading",

  fillField: "flex items-center gap-1 font-semibold",

  fillInput: [
    "w-24 rounded border border-tab-border bg-page px-2 py-1 text-sm font-normal",
    "text-heading outline-none focus:border-tab-focus",
    "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
    "[&::-webkit-outer-spin-button]:appearance-none",
  ].join(" "),

  clearButton: `ml-auto ${plateStyles.newLabelButton}`,
};
