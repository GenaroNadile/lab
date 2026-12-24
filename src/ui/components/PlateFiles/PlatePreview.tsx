import { COLUMNS, ROWS, type Plate, type Well } from "../PlateTable/plate";
import { styles } from "./styles";

type Props = {
  /** null while no file is loaded: the table shows empty wells */
  plate: Plate | null;
  /** Wells filled with PBS get a yellow tint, as in PlateTable; none when
   *  left out */
  isPbs?: (well: Well) => boolean;
};

/** Read-only 8 × 12 plate with the values extracted from a file */
export const PlatePreview = ({ plate, isPbs }: Props) => {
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
              <td
                key={col}
                className={
                  isPbs?.({ row: r, col: c }) ? styles.platePbsWell : styles.plateWell
                }
              >
                {plate?.[r][c] ?? ""}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
