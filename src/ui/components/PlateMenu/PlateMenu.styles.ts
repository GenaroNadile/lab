export const styles = {
  /** Right-click menu, opened at the mouse position (left/top set inline) */
  menu: "fixed z-50 min-w-44 py-1 rounded-md border border-tab-border bg-page shadow-lg",

  menuItem: [
    "block w-full px-3 py-1.5 text-left text-sm text-heading",
    "outline-none enabled:hover:bg-tab focus:bg-tab",
    "disabled:cursor-not-allowed disabled:opacity-50",
  ].join(" "),
};
