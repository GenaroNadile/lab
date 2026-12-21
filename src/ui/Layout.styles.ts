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

export const styles = {
  nav: "flex justify-start self-stretch px-4 pt-3 border-b border-tab-border",

  tabList: "flex",

  tab,

  activeTab: twMerge(
    tab,
    "z-10 text-heading before:bg-page before:border-b-page",
  ),
};
