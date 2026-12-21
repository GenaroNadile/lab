import { COLUMNS, ROWS } from "../Calculations/constants";
import type { Plate } from "../Calculations/types";
import { styles } from "./styles";

type Props = {
  /** null while no file is loaded: the table shows empty wells */
  plate: Plate | null;
};

/** Read-only 8 × 12 plate with the values extracted from a file */
export const PlatePreview = ({ plate }: Props) => {
  return (
    <table className={styles.plate}>
      <thead>
        <tr>
          <th aria-label="Fila" className={styles.plateCorner} />
          {COLUMNS.map((col) => (
            <th key={col} scope="col" className={styles.plateHeader}>
              {col}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {ROWS.map((row, r) => (
          <tr key={row}>
            <th scope="row" className={styles.plateHeader}>
              {row}
            </th>
            {COLUMNS.map((col, c) => (
              <td key={col} className={styles.plateWell}>
                {plate?.[r][c] ?? ""}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
