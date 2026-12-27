export const styles = {
  /** The chart fills its container's width; the height is set inline.
   *  In print, once makeScalable (index.tsx) has run (data-scalable), the
   *  drawing shrinks to the page's width, keeping its shape, so it isn't cut
   *  off on the right. Plotly sets its sizes inline, hence the !important. */
  chart: [
    "w-full print:break-inside-avoid print:[&_.modebar-container]:hidden",
    "print:data-scalable:h-auto!",
    "print:data-scalable:[&_.svg-container]:w-full!",
    "print:data-scalable:[&_.svg-container]:h-auto!",
    "print:data-scalable:[&_.svg-container]:[aspect-ratio:var(--plot-aspect)]",
    "print:data-scalable:[&_.main-svg]:w-full",
    "print:data-scalable:[&_.main-svg]:h-full",
  ].join(" "),

  /** Placeholder while Plotly loads, the same size as the chart */
  loading: "flex w-full items-center justify-center text-sm text-heading/60",
};
