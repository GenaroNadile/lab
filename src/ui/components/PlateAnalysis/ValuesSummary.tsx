import { styles } from "./PlateAnalysis.styles";
import type { SummaryValues } from "./types";

type Props = {
  /** null when a blank well has no value yet */
  values: SummaryValues | null;
  title?: string;
};

/** Shows the average, maximum and minimum of the wells marked as blanks */
export const ValuesSummary = ({ values, title }: Props) => {
  return (
    <section className={styles.blanks}>
      <h2>{title || "Blancos"}</h2>
      {values !== null ? (
        <table className={styles.summaryTable}>
          <thead>
            <tr>
              <th scope="col" className={styles.summaryHeader}>
                Promedio
              </th>
              <th scope="col" className={styles.summaryHeader}>
                Máximo
              </th>
              <th scope="col" className={styles.summaryHeader}>
                Mínimo
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.summaryCell}>{values.average}</td>
              <td className={styles.summaryCell}>{values.max}</td>
              <td className={styles.summaryCell}>{values.min}</td>
            </tr>
          </tbody>
        </table>
      ) : (
        <h3>Usa celdas con valores</h3>
      )}
    </section>
  );
};
