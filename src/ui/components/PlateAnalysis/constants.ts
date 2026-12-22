import { COLUMNS, ROWS } from "../PlateTable/plate";

export { COLUMNS, ROWS };

/** A well's name as printed on the plate, e.g. "B7" */
export const wellName = ({ row, col }: { row: number; col: number }) =>
  `${ROWS[row]}${COLUMNS[col]}`;

/** 4 significant digits, without trailing zeros: 0.12345 → "0.1235", 2.5 → "2.5" */
export const formatNumber = (n: number) => String(parseFloat(n.toPrecision(4)));

/** "Concentración", "µM" → "Concentración (µM)"; just the label without a unit */
export const withUnit = (label: string, unit?: string) =>
  unit ? `${label} (${unit})` : label;
