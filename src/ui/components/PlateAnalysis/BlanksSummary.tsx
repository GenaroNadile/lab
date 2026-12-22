import { styles } from "./PlateAnalysis.styles";
import type { BlanksValues } from "./types";

type Props = {
  /** null when a blank well has no value yet */
  blanksValues: BlanksValues | null;
};

/** Shows the average, maximum and minimum of the wells marked as blanks */
export const BlanksSummary = ({ blanksValues }: Props) => {
  return (
    <section className={styles.blanks}>
      <h2>Blancos</h2>
      {blanksValues !== null ? (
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
              <td className={styles.summaryCell}>{blanksValues.average}</td>
              <td className={styles.summaryCell}>{blanksValues.max}</td>
              <td className={styles.summaryCell}>{blanksValues.min}</td>
            </tr>
          </tbody>
        </table>
      ) : (
        <h3>Usa celdas con valores</h3>
      )}
    </section>
  );
};
