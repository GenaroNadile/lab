import { lazy, Suspense, useMemo, useSyncExternalStore } from "react";
import type { Config, Data, Layout, LayoutAxis } from "plotly.js-dist-min";
import { styles } from "./CrosshairChart.styles";

const Plot = lazy(() => import("./plot"));

export type ChartSeries = {
  /** Shown in the legend and the tooltip when there is more than one series */
  name: string;
  x: number[];
  y: number[];
  /** Error bar size for each point, e.g. the standard deviation of replicates */
  errorY?: number[];
  /** "lines+markers" by default; "markers" for raw points, "lines" for a fitted curve */
  mode?: "lines" | "markers" | "lines+markers";
  /** Line and marker color; a default palette is used otherwise */
  color?: string;
  /** false hides the series: it stays in the legend, greyed out. When any
   *  series sets this, the page controls visibility and clicking the legend
   *  does nothing. */
  visible?: boolean;
};

type Props = {
  series: ChartSeries[];
  xLabel: string;
  yLabel: string;
  /** Logarithmic x axis, e.g. for concentrations in a dose-response curve */
  logX?: boolean;
  /** Logarithmic y axis, e.g. for a log-log calibration curve */
  logY?: boolean;
  /** Fixed axis ranges, in data units (not logs, even on a log axis): the
   *  axes stay put when series are hidden or shown. Left out, the axis fits
   *  whatever is visible. A small margin is added so points at the edges
   *  aren't cut in half. */
  xRange?: [number, number];
  yRange?: [number, number];
  /** Decimals shown for y in the tooltip */
  decimals?: number;
  /** Height in pixels; the width follows the container */
  height?: number;
};

/** Default series colors, distinguishable in light and dark mode */
const PALETTE = ["#1e88e5", "#e53935", "#43a047", "#fb8c00", "#8e24aa", "#00897b"];

/** Color of the crosshair lines: the app's focus blue */
const SPIKE_COLOR = "#42a5f5";

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

const subscribeToColorScheme = (onChange: () => void) => {
  darkQuery.addEventListener("change", onChange);
  return () => darkQuery.removeEventListener("change", onChange);
};

/** true while the system is in dark mode; re-renders when it changes */
const useIsDark = () => useSyncExternalStore(subscribeToColorScheme, () => darkQuery.matches);

/** Reads one of the page's CSS variables (index.css), which change in dark mode */
const cssVar = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** An axis with a crosshair line: on hover, a dotted line runs across the plot
 *  through the hovered point, snapped to the data rather than the cursor */
/** Two optional numbers as a range, when both are there */
const pair = (min?: number, max?: number): [number, number] | undefined =>
  min !== undefined && max !== undefined ? [min, max] : undefined;

/** Share of the range added on each side of a fixed range */
const RANGE_MARGIN = 0.03;

/** A fixed range as Plotly takes it: in log10 units on a log axis, with a
 *  small margin on each side (in log units too, so it looks even) */
const axisRange = ([min, max]: [number, number], log: boolean): [number, number] => {
  const [from, to] = log ? [Math.log10(min), Math.log10(max)] : [min, max];
  // A single value would make an empty range: open it up a little
  const margin = (to - from || Math.abs(from) || 1) * RANGE_MARGIN;
  return [from - margin, to + margin];
};

const crosshairAxis = (
  title: string,
  gridColor: string,
  log = false,
  range?: [number, number],
): Partial<LayoutAxis> => ({
  title: { text: title },
  type: log ? "log" : "linear",
  ...(range && { range: axisRange(range, log), autorange: false }),
  showspikes: true,
  spikemode: "across",
  spikesnap: "data",
  spikethickness: 1,
  spikedash: "dot",
  spikecolor: SPIKE_COLOR,
  gridcolor: gridColor,
  zerolinecolor: gridColor,
  linecolor: gridColor,
});

/** Plotly draws its SVGs at a fixed pixel size, the window's width: in the
 *  PDF, whose page is narrower, the right side of the chart would be cut off.
 *  A viewBox lets the print styles (CrosshairChart.styles) scale the drawing
 *  down to the page; on screen it is drawn 1:1, so nothing changes there.
 *  Called after every redraw, as a resize changes the size. */
const makeScalable = (graphDiv: HTMLElement) => {
  const svgs = graphDiv.querySelectorAll<SVGSVGElement>("svg.main-svg");
  const width = svgs[0]?.getAttribute("width");
  const height = svgs[0]?.getAttribute("height");
  if (!width || !height) return;
  svgs.forEach((svg) => svg.setAttribute("viewBox", `0 0 ${width} ${height}`));
  graphDiv.style.setProperty("--plot-aspect", `${width} / ${height}`);
  // The print styles only apply with this: without the ratio above, the chart
  // would shrink to nothing instead of just being cut off
  graphDiv.dataset.scalable = "";
};

/** Plotly's graph div, which emits its own events */
type GraphDiv = HTMLElement & { on: (event: string, handler: () => void) => void };

const onInitialized = (_figure: unknown, graphDiv: Readonly<HTMLElement>) => {
  const gd = graphDiv as GraphDiv;
  makeScalable(gd);
  gd.on("plotly_afterplot", () => makeScalable(gd));
};

const config: Partial<Config> = {
  displaylogo: false,
  responsive: true,
  modeBarButtonsToRemove: ["lasso2d", "select2d"],
  toImageButtonOptions: { format: "png", filename: "grafico", scale: 2 },
};

/** Line chart that shows a vertical and a horizontal line through the hovered
 *  point, with its x and y values in a tooltip */
export const CrosshairChart = ({
  series,
  xLabel,
  yLabel,
  logX = false,
  logY = false,
  xRange,
  yRange,
  decimals = 3,
  height = 400,
}: Props) => {
  // Re-render when the color scheme changes, so the colors below are re-read
  useIsDark();
  const textColor = cssVar("--text-h");
  const gridColor = cssVar("--border");
  const background = cssVar("--bg");

  const data = useMemo<Data[]>(() => {
    // The series name only helps when there is more than one to tell apart
    const nameInTooltip = series.length > 1 ? "%{fullData.name}" : "";
    return series.map((s, i) => {
      const color = s.color ?? PALETTE[i % PALETTE.length];
      return {
        type: "scatter",
        name: s.name,
        x: s.x,
        y: s.y,
        mode: s.mode ?? "lines+markers",
        visible: s.visible === false ? "legendonly" : true,
        line: { color, width: 2 },
        marker: { color, size: 7 },
        error_y: s.errorY
          ? { type: "data", array: s.errorY, visible: true, color, thickness: 1 }
          : undefined,
        hovertemplate:
          // x with up to 4 significant digits: points along a fitted curve
          // have long decimals that mean nothing
          `${xLabel}: %{x:.4~g}<br>${yLabel}: %{y:.${decimals}f}` +
          `<extra>${nameInTooltip}</extra>`,
      };
    });
  }, [series, xLabel, yLabel, decimals]);

  const visibilityControlled = series.some((s) => s.visible !== undefined);

  // The ranges as plain numbers, so the layout below is only rebuilt when
  // they change, not every time the page passes a new array with the same values
  const [xMin, xMax] = xRange ?? [];
  const [yMin, yMax] = yRange ?? [];

  const layout = useMemo<Partial<Layout>>(
    () => ({
      height,
      autosize: true,
      hovermode: "closest",
      paper_bgcolor: "transparent",
      plot_bgcolor: "transparent",
      font: { color: textColor },
      margin: { t: 30, r: 20, b: 60, l: 70 },
      showlegend: series.length > 1,
      legend: {
        orientation: "h",
        x: 0,
        y: 1.1,
        ...(visibilityControlled && { itemclick: false, itemdoubleclick: false }),
      },
      hoverlabel: { bgcolor: background, bordercolor: SPIKE_COLOR, font: { color: textColor } },
      xaxis: crosshairAxis(xLabel, gridColor, logX, pair(xMin, xMax)),
      yaxis: crosshairAxis(yLabel, gridColor, logY, pair(yMin, yMax)),
    }),
    [
      height,
      series.length,
      visibilityControlled,
      xLabel,
      yLabel,
      logX,
      logY,
      xMin,
      xMax,
      yMin,
      yMax,
      textColor,
      gridColor,
      background,
    ],
  );

  return (
    <Suspense
      fallback={
        <div className={styles.loading} style={{ height }}>
          Cargando gráfico…
        </div>
      }
    >
      <Plot
        data={data}
        layout={layout}
        config={config}
        useResizeHandler
        onInitialized={onInitialized}
        className={styles.chart}
        style={{ height }}
      />
    </Suspense>
  );
};
