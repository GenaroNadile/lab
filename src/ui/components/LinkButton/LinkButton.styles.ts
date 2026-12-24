import { twMerge } from "tailwind-merge";

const button = [
  "inline-block px-6 py-2 rounded-md border border-tab-border",
  "bg-tab font-semibold text-tab-text no-underline hover:bg-tab-hover",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tab-focus",
].join(" ");

export const styles = {
  button,

  /** While disabled: faded, no hover */
  buttonDisabled: twMerge(button, "cursor-not-allowed opacity-50 hover:bg-tab"),
};
