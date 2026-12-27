import Plotly from "plotly.js-dist-min";
import createPlotlyComponent from "react-plotly.js/factory";

/** Plotly's React component, built on the prebuilt minified Plotly bundle.
 *  Kept in its own module so CrosshairChart can load it lazily: Plotly is
 *  large and only the screens that show a chart should pay for it. */
const Plot = createPlotlyComponent(Plotly);

export default Plot;

/** Plotly itself, for redrawing charts already on the page (see print.ts) */
export { Plotly };
