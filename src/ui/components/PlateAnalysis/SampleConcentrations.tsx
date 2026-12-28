import { useId } from "react";
import { twMerge } from "tailwind-merge";
import type { LabelsPlate, TagsPlate } from "../PlateTable/plate";
import { WellTag } from "../PlateTable/WellTag";
import { COLUMNS, formatNumber, ROWS, withUnit } from "./constants";
import { styles } from "./PlateAnalysis.styles";
import type { CalibrationFit } from "./calibration";
import { sampleFactor } from "./sampleFactor";
import { SampleGroups } from "./SampleGroups";
import { sampleGroups, wellResult, type SampleContext } from "./sampleResults";
import type { CurveOptions, Plate, SampleInputs, Well } from "./types";

type Props = {
  plate: Plate;
  /** Wells to interpolate: the ones with a sample, not blanks or standards */
  isSample: (well: Well) => boolean;
  blanksAverage: number;
  fit: CalibrationFit;
  /** Lowest and highest standard concentration: the calibrated range */
  range: { min: number; max: number };
  /** The concentrations' unit, when known */
  unit?: string;
  inputs: SampleInputs;
  onInputsChange: (inputs: SampleInputs) => void;
  /** A label per well, shown small at the top of the well as in PlateTable.
   *  None when left out */
  labels?: LabelsPlate;
  /** Each sample's own dilution, null where it has none */
  dilutions: Plate;
  /** A dilution or concentration per well, shown next to its label */
  tags?: TagsPlate;
} & Pick<CurveOptions, "withDilution" | "withPerGram">;

/** Each sample well's concentration, read off the calibration curve */
export const SampleConcentrations = ({
  plate,
  isSample,
  blanksAverage,
  fit,
  range,
  unit,
  inputs,
  onInputsChange,
  labels,
  dilutions,
  tags,
  withDilution = false,
  withPerGram = false,
}: Props) => {
  const dilutionId = useId();
  const volumeId = useId();
  const massId = useId();

  const options = { withDilution, withPerGram };
  // The factor of the wells without a dilution of their own
  const { factor, perGram } = sampleFactor(inputs, options);
  // µg/mL × mL of extract / g of sample = µg/g
  const resultUnit = perGram ? unit?.replace("/mL", "/g") : unit;

  /** One of the number fields above the table */
  const field = (key: keyof SampleInputs, id: string, label: string) => (
    <>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        step="any"
        min="0"
        className={styles.calculatorInput}
        value={inputs[key]}
        onChange={(e) => onInputsChange({ ...inputs, [key]: e.target.value })}
      />
    </>
  );

  const context: SampleContext = {
    plate,
    isSample,
    dilutions,
    generalDilution: sampleFactor(inputs, { withDilution }).factor,
    factorOf: (dilution) => sampleFactor(inputs, options, dilution).factor,
    blanksAverage,
    fit,
    range,
  };

  /** What a well shows, and how */
  const cell = (well: Well) => {
    const result = wellResult(context, well);
    switch (result.status) {
      case "empty":
        return { text: "", className: styles.resultWell, title: undefined };
      case "invalid":
        return {
          text: "—",
          className: styles.outOfRangeWell,
          title: "La curva no da una concentración válida para esta absorbancia",
        };
      case "extrapolated":
        return {
          text: formatNumber(result.concentration),
          className: styles.outOfRangeWell,
          title: "Extrapolado: fuera del rango de los estándares",
        };
      case "ok":
        return {
          text: formatNumber(result.concentration),
          className: styles.resultWell,
          title: undefined,
        };
    }
  };

  return (
    <>
      <div className={styles.samples}>
        <h3 className={styles.curveHint}>
          {withUnit(perGram ? "Contenido de las muestras" : "Concentración de las muestras", resultUnit)}
        </h3>
        {(withDilution || withPerGram) && (
          <>
            <div className={styles.calculatorRow}>
              {withDilution && field("dilution", dilutionId, "Factor de dilución general")}
              {withPerGram && field("volume", volumeId, "Volumen de extracto (mL)")}
              {withPerGram && field("mass", massId, "Masa de muestra (g)")}
              {factor === null && (
                <span className={styles.calculatorWarning}>
                  {perGram
                    ? "Completá los campos con números mayores que 0"
                    : "Ingresá un número mayor que 0"}
                </span>
              )}
            </div>
            {withDilution && (
              <p className={styles.legend}>
                Para una dilución 1:10 (1 parte en 10 totales), ingresá 10. Se usa
                en las muestras sin una dilución propia. La tabla muestra la
                concentración del pocillo × su factor; el rango de los estándares
                y la calculadora usan la del pocillo, sin corregir.
              </p>
            )}
            {withPerGram && (
              <p className={styles.legend}>
                Con el volumen y la masa, el resultado se da por gramo de muestra.
                Dejalos vacíos para ver la concentración del extracto.
              </p>
            )}
          </>
        )}
        <table className={styles.plate}>
          <thead>
            <tr>
              <th aria-label="Fila" className={styles.corner} />
              {COLUMNS.map((col) => (
                <th key={col} scope="col" className={styles.header}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row, r) => (
              <tr key={row}>
                <th scope="row" className={styles.header}>
                  {row}
                </th>
                {COLUMNS.map((col, c) => {
                  const { text, className, title } = cell({ row: r, col: c });
                  const label = labels?.[r][c] ?? null;
                  const tag = tags?.[r][c] ?? null;
                  return (
                    <td
                      key={col}
                      // The value moves down, clear of the label
                      className={
                        label !== null || tag !== null
                          ? twMerge(className, "pt-3")
                          : className
                      }
                      // The full label on hover (a long one is cut short), and
                      // then why the well is amber, if it is
                      title={
                        [
                          [label, tag].filter(Boolean).join(" · "),
                          title,
                        ]
                          .filter(Boolean)
                          .join("\n") || undefined
                      }
                    >
                      <WellTag label={label} tag={tag} />
                      {text}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {/* Not a <p>: the section around this one only shows them in the PDF */}
        <div className={styles.legend}>
          En ámbar: fuera del rango de los estándares ({formatNumber(range.min)} a{" "}
          {formatNumber(range.max)}
          {unit && ` ${unit}`}), extrapolado, o sin concentración válida (—). Conviene
          diluir y repetir esas muestras.
        </div>
      </div>
      <SampleGroups
        groups={labels ? sampleGroups(context, labels) : []}
        resultTitle={perGram ? "Contenido medio" : "Concentración media"}
        unit={resultUnit}
      />
    </>
  );
};
