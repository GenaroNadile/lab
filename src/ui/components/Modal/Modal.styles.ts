export const styles = {
  /** The <dialog> itself: no padding of its own, so a click on it (and not on
   *  its content) is a click on the tint around the content. The tint is its
   *  ::backdrop: black at 60%, so the page still shows through */
  dialog: [
    "m-auto max-h-[90vh] max-w-[90vw] overflow-visible bg-transparent p-0",
    "backdrop:bg-black/60 print:hidden",
  ].join(" "),

  /** The box around the content. text-left overrides the centered text
   *  everything inherits from #root */
  panel: [
    "relative max-h-[90vh] overflow-auto rounded-lg border border-tab-border",
    "bg-page p-6 text-left text-heading shadow-xl",
  ].join(" "),

  /** Title row: the title and the close button */
  header: "mb-1 flex items-start justify-between gap-6",

  title: "text-lg font-semibold",

  /** × in the top right corner */
  closeButton: [
    "-mr-2 -mt-1 rounded px-2 text-2xl leading-none text-heading opacity-60",
    "hover:opacity-100 focus-visible:outline-2 focus-visible:outline-tab-focus",
  ].join(" "),

  /** Close button when there is no title: in the corner, over the content */
  closeButtonFloating: "absolute right-3 top-2",
};
