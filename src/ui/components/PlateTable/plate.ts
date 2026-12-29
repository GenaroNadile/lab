/** Row letters of a 96-well plate */
export const ROWS = ["A", "B", "C", "D", "E", "F", "G", "H"];

/** Column numbers of a 96-well plate: 1 to 12 */
export const COLUMNS = Array.from({ length: 12 }, (_, i) => i + 1);

/** One value per well: plate[row][column], null while the well is empty */
export type Plate = (number | null)[][];

/** One value per well: plate[row][column], null while the well is not labeled */
export type LabelsPlate = (string | null)[][];

/** A short text per well, shown whole next to its label: its dilution ("1:10")
 *  or its concentration ("C 50"). null while the well has none */
export type TagsPlate = (string | null)[][];

/** A well's position: indexes into ROWS (0 = A) and COLUMNS (0 = 1) */
export type Well = { row: number; col: number };

/** Whether two positions are the same well */
export const isSameWell = (a: Well, b: Well) =>
  a.row === b.row && a.col === b.col;

/** A column's wells, from A to H */
export const columnWells = (col: number): Well[] =>
  ROWS.map((_, row) => ({ row, col }));

/** A row's wells, from 1 to 12 */
export const rowWells = (row: number): Well[] =>
  COLUMNS.map((_, col) => ({ row, col }));

/** 10 → "1:10" */
export const dilutionText = (dilution: number) => `1:${dilution}`;

/** What was typed, when it is a finite number above 0; null otherwise */
export const positiveNumber = (input: string): number | null => {
  const n = Number(input);
  return Number.isFinite(n) && n > 0 ? n : null;
};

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

/** A copy of the plate with the same value in all of the wells given */
export const withWells = (
  plate: Plate,
  wells: Well[],
  value: number | null,
): Plate =>
  plate.map((values, row) =>
    values.map((current, col) =>
      wells.some((w) => isSameWell(w, { row, col })) ? value : current,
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

/** plate − amount in every well with a value, also 0; the empty ones stay empty */
export const subtractValue = (plate: Plate, amount: number): Plate =>
  plate.map((values) =>
    values.map((value) =>
      // toFixed + parseFloat removes float noise like 0.30000000000000004
      value === null ? null : parseFloat((value - amount).toFixed(6)),
    ),
  );
