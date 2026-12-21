export const styles = {
  page: "flex flex-col items-center gap-6 p-6",

  /** The disclaimer: amber, so it reads as a warning and not as an error */
  notice: [
    "max-w-2xl rounded-md border border-amber-400 bg-amber-50 p-4 text-left",
    "text-amber-950 dark:border-amber-500/60 dark:bg-amber-950/40 dark:text-amber-100",
  ].join(" "),

  noticeTitle: "mb-2 font-semibold",

  noticeList: "list-disc space-y-1 pl-5 text-sm",
};
