import type { Layout } from "plotly.js-dist-min";

const PRINT_SIZE = { width: 1000, height: 500 };

type GraphDiv = HTMLElement & { layout?: Partial<Layout> };

export const resizeChartsForPrint = async (): Promise<() => Promise<void>> => {
  const charts = [...document.querySelectorAll<GraphDiv>(".js-plotly-plot")];
  if (!charts.length) return async () => {};

  // Already loaded, as there are charts: this only gets hold of it
  const { Plotly } = await import("./plot");
  const heights = charts.map((gd) => gd.layout?.height);

  await Promise.all(
    charts.map((gd) => Plotly.relayout(gd, { ...PRINT_SIZE, autosize: false })),
  );

  return async () => {
    await Promise.all(
      charts.map((gd, i) =>
        // width null: as wide as the container again
        Plotly.relayout(gd, {
          autosize: true,
          width: null,
          height: heights[i],
        } as unknown as Partial<Layout>),
      ),
    );
  };
};
