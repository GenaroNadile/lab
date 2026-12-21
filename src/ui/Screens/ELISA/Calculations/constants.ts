/** Row letters of a 96-well plate */
export const ROWS = ["A", "B", "C", "D", "E", "F", "G", "H"];

/** Column numbers of a 96-well plate: 1 to 12 */
export const COLUMNS = Array.from({ length: 12 }, (_, i) => i + 1);

/** A well's name as printed on the plate, e.g. "B7" */
export const wellName = ({ row, col }: { row: number; col: number }) =>
  `${ROWS[row]}${COLUMNS[col]}`;

/** 4 significant digits, without trailing zeros: 0.12345 → "0.1235", 2.5 → "2.5" */
export const formatNumber = (n: number) => String(parseFloat(n.toPrecision(4)));
