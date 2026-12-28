import {
  COLUMNS,
  ROWS,
  type LabelsPlate,
  type Plate,
  type TagsPlate,
  type Well,
} from "../PlateTable/plate";
import { WellTag } from "../PlateTable/WellTag";
import { styles } from "./styles";

type Props = {
  /** null while no file is loaded: the table shows empty wells */
  plate: Plate | null;
  /** Wells filled with PBS get a yellow tint, as in PlateTable; none when
   *  left out */
  isPbs?: (well: Well) => boolean;
  /** A label per well, shown small at the top of the well as in PlateTable.
   *  Only shown: they can't be changed here. None when left out */
  labels?: LabelsPlate;
  /** A dilution or concentration per well, shown next to its label */
  tags?: TagsPlate;
};

/** Read-only 8 × 12 plate with the values extracted from a file */
export const PlatePreview = ({ plate, isPbs, labels, tags }: Props) => {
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
            {COLUMNS.map((col, c) => {
              const label = labels?.[r][c] ?? null;
              const tag = tags?.[r][c] ?? null;
              const isPbsWell = isPbs?.({ row: r, col: c });
              return (
                <td
                  key={col}
                  // The full label on hover: a long one is cut short
                  title={[label, tag].filter(Boolean).join(" · ") || undefined}
                  className={
                    label !== null || tag !== null
                      ? isPbsWell
                        ? styles.labeledPlatePbsWell
                        : styles.labeledPlateWell
                      : isPbsWell
                        ? styles.platePbsWell
                        : styles.plateWell
                  }
                >
                  <WellTag label={label} tag={tag} />
                  {plate?.[r][c] ?? ""}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
