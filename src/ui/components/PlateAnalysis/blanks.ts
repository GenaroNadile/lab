import { isSameWell, type Plate, type Well } from "../PlateTable/plate";

export const hasValue = (plate: Plate, { row, col }: Well) =>
  plate[row][col] !== null;

export const markBlank = (blanks: Well[], well: Well, plate: Plate): Well[] =>
  !hasValue(plate, well) || blanks.some((b) => isSameWell(b, well))
    ? blanks
    : [...blanks, well];

export const filledBlanks = (blanks: Well[], plate: Plate): Well[] =>
  blanks.filter((well) => hasValue(plate, well));
