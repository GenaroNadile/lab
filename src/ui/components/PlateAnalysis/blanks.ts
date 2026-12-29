import { isSameWell, type Plate, type Well } from "../PlateTable/plate";

/** Whether the well holds a reading; 0 is one */
export const hasValue = (plate: Plate, { row, col }: Well) =>
  plate[row][col] !== null;

/** The blanks with one more well. An empty well can't be a blank: it has
 *  nothing to average, so the list stays as it was */
export const markBlank = (blanks: Well[], well: Well, plate: Plate): Well[] =>
  !hasValue(plate, well) || blanks.some((b) => isSameWell(b, well))
    ? blanks
    : [...blanks, well];

/** The blanks that still have a value: one that was emptied stops being a blank */
export const filledBlanks = (blanks: Well[], plate: Plate): Well[] =>
  blanks.filter((well) => hasValue(plate, well));
