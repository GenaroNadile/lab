/** Row letters of a 96-well plate */
export const ROWS = ["A", "B", "C", "D", "E", "F", "G", "H"];

/** Column numbers of a 96-well plate: 1 to 12 */
export const COLUMNS = Array.from({ length: 12 }, (_, i) => i + 1);

/** One value per well: plate[row][column], null while the well is empty */
export type Plate = (number | null)[][];

/** One value per well: plate[row][column], null while the well is not labeled */
export type LabelsPlate = (string | null)[][];

/** A well's position: indexes into ROWS (0 = A) and COLUMNS (0 = 1) */
export type Well = { row: number; col: number };

/** Whether two positions are the same well */
export const isSameWell = (a: Well, b: Well) =>
  a.row === b.row && a.col === b.col;

export const createEmptyPlate = (): Plate =>
  ROWS.map(() => COLUMNS.map(() => null));

/** A copy of the plate with one well changed to what was typed ("" empties it) */
export const withWell = (
  plate: Plate,
  { row, col }: Well,
  input: string,
): Plate =>
  plate.map((values, r) =>
    r !== row
      ? values
      : values.map((value, c) =>
          c !== col ? value : input === "" ? null : Number(input),
        ),
  );

/** plate − reference, well by well: null where either one has no value */
export const subtractPlate = (plate: Plate, reference: Plate): Plate =>
  plate.map((values, r) =>
    values.map((value, c) => {
      const other = reference[r][c];
      if (value === null || other === null) return null;
      // toFixed + parseFloat removes float noise like 0.30000000000000004
      return parseFloat((value - other).toFixed(6));
    }),
  );
