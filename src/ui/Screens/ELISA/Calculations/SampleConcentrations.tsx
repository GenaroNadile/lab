import { COLUMNS, formatNumber, ROWS } from "./constants";
import { styles } from "./ELISA.styles";
import type { CalibrationFit } from "./calibration";
import type { Plate, Well } from "./types";

type Props = {
  plate: Plate;
  /** Wells to interpolate: the ones with a sample, not blanks or standards */
  isSample: (well: Well) => boolean;
  blanksAverage: number;
  fit: CalibrationFit;
  /** Lowest and highest standard concentration: the calibrated range */
  range: { min: number; max: number };
};

/** Each sample well's concentration, read off the calibration curve */
export const SampleConcentrations = ({
  plate,
  isSample,
  blanksAverage,
  fit,
  range,
}: Props) => {
  /** What a well shows, and how */
  const cell = (well: Well) => {
    const value = plate[well.row][well.col];
    if (!isSample(well) || value === null) {
      return { text: "", className: styles.resultWell, title: undefined };
    }
    const concentration = fit.inverse(value - blanksAverage);
    if (concentration === null) {
      return {
        text: "—",
        className: styles.outOfRangeWell,
        title: "La curva no da una concentración válida para esta absorbancia",
      };
    }
    if (concentration < range.min || concentration > range.max) {
      return {
        text: formatNumber(concentration),
        className: styles.outOfRangeWell,
        title: "Extrapolado: fuera del rango de los estándares",
      };
    }
    return { text: formatNumber(concentration), className: styles.resultWell, title: undefined };
  };

  return (
    <>
      <h3 className={styles.curveHint}>Concentración de las muestras</h3>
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
                return (
                  <td key={col} className={className} title={title}>
                    {text}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.legend}>
        En ámbar: fuera del rango de los estándares ({formatNumber(range.min)} a{" "}
        {formatNumber(range.max)}), extrapolado, o sin concentración válida (—). Conviene
        diluir y repetir esas muestras.
      </p>
    </>
  );
};
