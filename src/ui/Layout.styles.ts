import { twMerge } from "tailwind-merge";

const tab = [
  "relative isolate box-border whitespace-nowrap not-first:-ml-6 -mb-px",
  "px-7 py-2 text-center font-medium no-underline text-tab-text",

  "before:absolute before:inset-0 before:-z-10 before:rounded-t-md",
  "before:border before:border-tab-border before:bg-tab",
  "before:origin-bottom before:[transform:scaleY(1.3)_perspective(0.5em)_rotateX(5deg)]",
  "before:transition-colors before:duration-150",

  "hover:before:bg-tab-hover",
  "focus-visible:outline-none focus-visible:before:outline-2",
  "focus-visible:before:outline-offset-2 focus-visible:before:outline-tab-focus",
].join(" ");

/** Each tab's color: replaces the app's tab colors (see index.css) inside the
 *  element that has it, which is the tab itself and, while open, its page */
const tabColors = {
  yellow: [
    "[--color-tab:#fff0b3] [--color-tab-hover:#ffe48a] [--color-tab-border:#f2c94c]",
    "[--color-tab-text:#5c4300] [--color-tab-focus:#d9a400]",
  ].join(" "),
  /** Same as index.css. Written out because the tab sits inside the nav,
   *  which takes the open tab's color */
  blue: [
    "[--color-tab:#bbdefb] [--color-tab-hover:#a7d3f8] [--color-tab-border:#90caf9]",
    "[--color-tab-text:#0d3c61] [--color-tab-focus:#42a5f5]",
  ].join(" "),
  red: [
    "[--color-tab:#ffcdd2] [--color-tab-hover:#f9b4bb] [--color-tab-border:#ef9a9a]",
    "[--color-tab-text:#6d1217] [--color-tab-focus:#e55353]",
  ].join(" "),
  green: [
    "[--color-tab:#c8e6c9] [--color-tab-hover:#b2dbb4] [--color-tab-border:#81c784]",
    "[--color-tab-text:#1b4d20] [--color-tab-focus:#43a047]",
  ].join(" "),
};

export type TabColor = keyof typeof tabColors;

export const styles = {
  nav: "flex justify-start self-stretch px-4 pt-3 border-b border-tab-border print:hidden",

  tabList: "flex",

  /** The export's error: narrow, as it is only text */
  errorModal: "max-w-md",

  exportButton: [
    "ml-auto mb-2 self-center inline-flex size-9 items-center justify-center",
    "rounded-full border border-tab-border bg-tab text-tab-text hover:bg-tab-hover",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tab-focus",
    "disabled:cursor-wait disabled:opacity-50 print:hidden",
  ].join(" "),

  /** The PDF icon inside it, in the button's text color */
  exportButtonIcon: "size-5 bg-current",

  page: "accent-tab-focus",

  tabColors,

  tab,

  activeTab: twMerge(
    tab,
    "z-10 text-heading before:bg-page before:border-b-page",
  ),
};
