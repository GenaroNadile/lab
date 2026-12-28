import { dilutionText } from "../PlateTable/plate";
import { formatNumber, wellName, withUnit } from "./constants";
import { styles } from "./PlateAnalysis.styles";
import type { SampleGroup } from "./sampleResults";

type Props = {
  groups: SampleGroup[];
  /** Title of the results' column: "Concentración media" */
  resultTitle: string;
  unit?: string;
};

const orDash = (n: number | null) => (n === null ? "—" : formatNumber(n));

/** Averages of the labeled samples' replicates: a row per sample and dilution.
 *  Its texts are not <p>: the section around it only shows those in the PDF */
export const SampleGroups = ({ groups, resultTitle, unit }: Props) => (
  <div className={styles.samples}>
    <h3 className={styles.curveHint}>Promedios por muestra</h3>
    {groups.length === 0 ? (
      <div className={styles.legend}>
        Etiquetá los pocillos de las muestras, desde el menú de la esquina de la
        placa, para ver el promedio de sus réplicas.
      </div>
    ) : (
      <>
        <table className={styles.summaryTable}>
          <thead>
            <tr>
              {[
                "Muestra",
                "Dilución",
                "Pocillos",
                "n",
                "Absorbancia media − blancos",
                withUnit(resultTitle, unit),
                "SD",
                "CV%",
              ].map((title) => (
                <th key={title} scope="col" className={styles.groupsHeader}>
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => {
              const { label, dilution, wells, n, cv, outOfRange } = group;
              const cell = outOfRange
                ? styles.outOfRangeCell
                : styles.summaryCell;
              return (
                <tr
                  key={`${dilution}|${label}`}
                  title={
                    outOfRange
                      ? "Alguna réplica está fuera del rango de los estándares o no tiene una concentración válida"
                      : undefined
                  }
                >
                  <td className={cell}>{label}</td>
                  <td className={cell}>
                    {dilution === null ? "—" : dilutionText(dilution)}
                  </td>
                  <td className={cell}>{wells.map(wellName).join(", ")}</td>
                  <td className={cell}>
                    {n === wells.length ? n : `${n}\u00a0de\u00a0${wells.length}`}
                  </td>
                  <td className={cell}>{orDash(group.meanAbsorbance)}</td>
                  <td className={cell}>{orDash(group.meanConcentration)}</td>
                  <td className={cell}>{orDash(group.sd)}</td>
                  <td className={cell}>{cv === null ? "—" : cv.toFixed(1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className={styles.legend}>
          Promedio de los resultados de cada pocillo, ya corregidos por la
          dilución. n: réplicas promediadas; las que no tienen un resultado válido
          quedan afuera. En violeta: alguna réplica está fuera del rango de los
          estándares o no tiene una concentración válida.
        </div>
      </>
    )}
  </div>
);
