import { useMemo, useState } from "react";
import { CrosshairChart, type ChartSeries } from "../CrosshairChart";
import {
  FIT_MODELS,
  fitCalibration,
  haveSameAbsorbance,
  MIN_CONCENTRATIONS,
  sampleCurve,
  usableReadings,
  type FitModel,
} from "./calibration";
import { formatNumber, wellName, withUnit } from "./constants";
import { CurveCalculator } from "./CurveCalculator";
import { standardCurvePoints, standardReadings } from "./curvePoints";
import { styles } from "./PlateAnalysis.styles";
import { SampleConcentrations } from "./SampleConcentrations";
import type { LabelsPlate, TagsPlate } from "../PlateTable/plate";
import type {
  CurveOptions,
  Plate,
  SampleInputs,
  Standard,
  Well,
} from "./types";

const DEFAULT_FIT_MODELS: FitModel[] = ["linear", "loglog", "4pl"];

type Props = {
  standards: Standard[];
  plate: Plate;
  /** Subtracted from every value; 0 when there are no blanks */
  blanksAverage: number;
  /** Wells holding samples, whose concentration is read off the curve */
  isSample: (well: Well) => boolean;
  /** A standard's concentration input changed: raw text, "" when cleared */
  onConcentrationChange: (well: Well, input: string) => void;
  /** A label per well, shown in the samples' concentrations table */
  labels?: LabelsPlate;
  /** Each sample's own dilution, null where it has none */
  dilutions: Plate;
  /** A dilution or concentration per well, shown next to its label */
  tags?: TagsPlate;
} & CurveOptions;

/** The standards and their concentrations, the calibration curve fitted to
 *  them, and the samples' concentrations interpolated from it */
export const StandardCurve = ({
  standards,
  plate,
  blanksAverage,
  isSample,
  onConcentrationChange,
  labels,
  dilutions,
  tags,
  fitModels = DEFAULT_FIT_MODELS,
  units = [],
  withDilution = false,
  withPerGram = false,
}: Props) => {
  const [model, setModel] = useState<FitModel>(fitModels[0]);
  /** The unit the standards are typed in: a label, nothing is converted */
  const [unit, setUnit] = useState<string | undefined>(units[0]);
  /** Kept here and not next to the samples, which unmount whenever there is
   *  no fit */
  const [sampleInputs, setSampleInputs] = useState<SampleInputs>({
    dilution: "1",
    volume: "",
    mass: "",
  });
  /** Log concentration axis, chosen by the user for 4PL only: a straight
   *  line only looks straight on the axes it was fitted on */
  const [logX4pl, setLogX4pl] = useState(true);
  const [showPoints, setShowPoints] = useState(true);
  const [showCurve, setShowCurve] = useState(true);

  const logX = model === "loglog" || (model === "4pl" && logX4pl);
  const logY = model === "loglog";
  const isCurved = model === "4pl" || model === "quadratic";

  // Listed in the order the plate is read: down each column, A to H
  const sortedStandards = useMemo(
    () =>
      [...standards].sort(
        (a, b) => a.well.col - b.well.col || a.well.row - b.well.row,
      ),
    [standards],
  );

  const readings = useMemo(
    () => standardReadings(standards, plate, blanksAverage),
    [standards, plate, blanksAverage],
  );
  const usable = useMemo(
    () => usableReadings(model, readings),
    [model, readings],
  );
  const points = useMemo(() => standardCurvePoints(usable), [usable]);
  const fit = useMemo(() => fitCalibration(model, readings), [model, readings]);

  // A log axis can't show values of 0 or less
  const plotted = points.filter(
    (p) => (!logX || p.concentration > 0) && (!logY || p.mean > 0),
  );

  const series = useMemo<ChartSeries[]>(() => {
    const standardsSeries: ChartSeries = {
      name: "Estándares",
      x: plotted.map((p) => p.concentration),
      y: plotted.map((p) => p.mean),
      errorY: plotted.map((p) => p.sd),
      // Joined by straight lines only while there is no fitted curve
      mode: fit ? "markers" : "lines+markers",
      visible: showPoints,
    };
    if (!fit || plotted.length < 2) return [standardsSeries];

    const from = plotted[0].concentration;
    const to = plotted[plotted.length - 1].concentration;
    const label = FIT_MODELS.find((m) => m.value === model)?.label ?? model;
    return [
      standardsSeries,
      {
        name: `Ajuste ${label}`,
        ...sampleCurve(fit, from, to, logX),
        mode: "lines",
        visible: showCurve,
      },
    ];
  }, [plotted, fit, logX, model, showPoints, showCurve]);

  // Fixed axes, from every series whether shown or not, so hiding the points
  // or the line doesn't move them: x from the lowest to the highest
  // concentration, y covering the points with their error bars and the line
  const axisRanges = useMemo(() => {
    if (plotted.length < 2) return null;
    const xRange: [number, number] = [
      plotted[0].concentration,
      plotted[plotted.length - 1].concentration,
    ];
    const ys = series.flatMap((s) =>
      s.y.flatMap((y, i) => {
        const sd = s.errorY?.[i] ?? 0;
        return [y - sd, y + sd];
      }),
    );
    // A log axis can only take values above 0
    const usable = ys.filter((y) => Number.isFinite(y) && (!logY || y > 0));
    if (usable.length === 0) return { xRange, yRange: undefined };
    const yRange: [number, number] = [Math.min(...usable), Math.max(...usable)];
    return { xRange, yRange };
  }, [plotted, series, logY]);

  const range = points.length
    ? {
        min: points[0].concentration,
        max: points[points.length - 1].concentration,
      }
    : null;

  const distinctConcentrations = points.length;
  const skippedForLogLog =
    model === "loglog" && usable.length < readings.length;

  return (
    <section className={styles.standards}>
      <h2>Curva de calibración</h2>
      {standards.length === 0 ? (
        <h3>Marcá pocillos como estándar con clic derecho</h3>
      ) : (
        <>
          {units.length > 1 && (
            <label className={styles.chartOption}>
              Unidad de los estándares
              <select
                className={styles.fitSelect}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              >
                {units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </label>
          )}
          <table className={styles.summaryTable}>
            <thead>
              <tr>
                <th scope="col" className={styles.summaryHeader}>
                  Pocillo
                </th>
                <th scope="col" className={styles.summaryHeader}>
                  {withUnit("Concentración", unit)}
                </th>
                <th scope="col" className={styles.summaryHeader}>
                  Valor − blancos
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedStandards.map(({ well, concentration }) => {
                const name = wellName(well);
                const value = plate[well.row][well.col];
                return (
                  <tr key={name}>
                    <td className={styles.summaryCell}>{name}</td>
                    <td className={styles.well}>
                      <input
                        type="number"
                        step="any"
                        // Stops the arrows at 0; withConcentration rejects
                        // the negative numbers typed or pasted
                        min="0"
                        aria-label={`Concentración de ${name}`}
                        className={styles.wellInput}
                        value={concentration ?? ""}
                        onChange={(e) =>
                          onConcentrationChange(well, e.target.value)
                        }
                        // A lone "-" reads as "": React sees nothing to
                        // change, so it is cleared here
                        onBlur={(e) => {
                          if (e.target.validity.badInput) e.target.value = "";
                        }}
                      />
                    </td>
                    <td className={styles.summaryCell}>
                      {value === null
                        ? "—"
                        : // toFixed + parseFloat removes float noise
                          parseFloat((value - blanksAverage).toFixed(6))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className={styles.chartOptions}>
            <label className={styles.chartOption}>
              Tipo de ajuste
              <select
                className={styles.fitSelect}
                value={model}
                onChange={(e) => setModel(e.target.value as FitModel)}
              >
                {FIT_MODELS.filter((m) => fitModels.includes(m.value)).map(
                  ({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ),
                )}
              </select>
            </label>
            {model === "4pl" && (
              <label className={styles.chartOption}>
                <input
                  type="checkbox"
                  checked={logX4pl}
                  onChange={(e) => setLogX4pl(e.target.checked)}
                />
                Escala logarítmica en concentración
              </label>
            )}
            <label className={styles.chartOption}>
              <input
                type="checkbox"
                checked={showPoints}
                onChange={(e) => setShowPoints(e.target.checked)}
              />
              Mostrar puntos
            </label>
            {fit && (
              <label className={styles.chartOption}>
                <input
                  type="checkbox"
                  checked={showCurve}
                  onChange={(e) => setShowCurve(e.target.checked)}
                />
                Mostrar{" "}
                {isCurved ? "curva" : "recta"}
              </label>
            )}
          </div>
          {skippedForLogLog && (
            <p className={styles.legend}>
              Log-log: se omiten los estándares con concentración 0 o
              absorbancia ≤ 0, porque no tienen logaritmo.
            </p>
          )}

          {/* Its <p> only show in the PDF: the alerts are <div>, to show on screen */}
          <div className={styles.graph}>
            <p>Modelo: {model}</p>
            {plotted.length >= 2 ? (
              <CrosshairChart
                xLabel={withUnit("Concentración", unit)}
                yLabel="Absorbancia − blancos"
                logX={logX}
                logY={logY}
                xRange={axisRanges?.xRange}
                yRange={axisRanges?.yRange}
                series={series}
              />
            ) : (
              <h3 className={styles.curveHint}>
                Hacen falta al menos dos concentraciones con valor para la curva
              </h3>
            )}

            {fit && range ? (
              <>
                <h3 className={styles.curveHint}>Ajuste</h3>
                <p className={styles.legend}>{fit.formula}</p>
                <table className={styles.summaryTable}>
                  <thead>
                    <tr>
                      {fit.params.map(({ label }) => (
                        <th
                          key={label}
                          scope="col"
                          className={styles.summaryHeader}
                        >
                          {label}
                        </th>
                      ))}
                      <th scope="col" className={styles.summaryHeader}>
                        R²
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {fit.params.map(({ label, value }) => (
                        <td key={label} className={styles.summaryCell}>
                          {formatNumber(value)}
                        </td>
                      ))}
                      <td className={styles.summaryCell}>
                        {fit.r2.toFixed(4)}
                      </td>
                    </tr>
                  </tbody>
                </table>
                <table className={styles.summaryTable}>
                  <tbody>
                    {[
                      {
                        label: `Ecuación de la ${isCurved ? "curva" : "recta"}`,
                        equation: fit.equation("x", "y"),
                      },
                      {
                        label: "Ecuación de absorbancia",
                        equation: fit.equation("CONC", "ABS"),
                      },
                      {
                        label: "Despeje concentración",
                        equation: fit.solvedEquation("CONC", "ABS"),
                      },
                    ].map(({ label, equation }) => (
                      <tr key={label}>
                        <th scope="row" className={styles.summaryHeader}>
                          {label}
                        </th>
                        <td className={styles.summaryCell}>{equation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {fit.warning && (
                  <div role="alert" className={styles.fitWarning}>
                    {fit.warning}
                  </div>
                )}
                <SampleConcentrations
                  plate={plate}
                  isSample={isSample}
                  blanksAverage={blanksAverage}
                  fit={fit}
                  range={range}
                  unit={unit}
                  inputs={sampleInputs}
                  onInputsChange={setSampleInputs}
                  labels={labels}
                  dilutions={dilutions}
                  tags={tags}
                  withDilution={withDilution}
                  withPerGram={withPerGram}
                />
                <CurveCalculator fit={fit} range={range} unit={unit} />
              </>
            ) : (
              plotted.length >= 2 &&
              (distinctConcentrations >= MIN_CONCENTRATIONS[model] &&
              haveSameAbsorbance(usable) ? (
                <div role="alert" className={styles.fitWarning}>
                  Todos los estándares tienen la misma absorbancia: no se puede
                  ajustar una curva ni calcular concentraciones. Revisá los
                  valores y los pocillos marcados como estándar.
                </div>
              ) : (
                <h3 className={styles.curveHint}>
                  {distinctConcentrations < MIN_CONCENTRATIONS[model]
                    ? `Este ajuste necesita al menos ${MIN_CONCENTRATIONS[model]} concentraciones distintas`
                    : "No se pudo ajustar la curva a estos estándares"}
                </h3>
              ))
            )}
          </div>
        </>
      )}
    </section>
  );
};
