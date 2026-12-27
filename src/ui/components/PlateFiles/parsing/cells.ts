import type { Plate, LabelsPlate } from "../../PlateTable/plate";

/** One cell as it comes out of the file: numbers stay numbers, empty cells are null */
export type Cell = string | number | boolean | null;

/** One sheet of a workbook (a CSV or text file has a single one) */
export type Sheet = { name: string; rows: Cell[][] };

/** A well inside a 96-well plate: indexes into ROWS (0 = A) and COLUMNS (0 = 1) */
export type WellPosition = { row: number; col: number };

/** A cell's text, trimmed. Non-breaking spaces (common in exports) count as spaces. */
export const text = (cell: Cell | undefined): string =>
  typeof cell === "string" ? cell.replace(/\u00a0/g, " ").trim() : "";

/** A cell as a number: accepts "0,123" (decimal comma) as well as "0.123".
 *  Anything that isn't a number (empty, "OVRFLW", "NaN", "*"...) becomes null. */
export const toNumber = (cell: Cell | undefined): number | null => {
  if (typeof cell === "number") return Number.isFinite(cell) ? cell : null;
  const value = text(cell);
  if (
    value === "" ||
    !/^[-+]?(\d+([.,]\d*)?|[.,]\d+)(e[-+]?\d+)?$/i.test(value)
  )
    return null;
  return Number(value.replace(",", "."));
};

/** "A1", "A01" or "a1" → its position, when it's a well of a 96-well plate (A-H, 1-12) */
export const wellPosition = (cell: Cell | undefined): WellPosition | null => {
  const match = /^([A-H])0?(\d{1,2})$/i.exec(text(cell));
  if (!match) return null;
  const col = Number(match[2]);
  if (col < 1 || col > 12) return null;
  return { row: match[1].toUpperCase().charCodeAt(0) - 65, col: col - 1 };
};

/** True for well names outside a 96-well plate, like "I1", "A13" or "P24":
 *  a list with them is from a 384 or 1536-well plate */
export const isLargePlateWell = (cell: Cell | undefined): boolean =>
  // Rows I-P (384) or AA-AF (1536), or columns 13-48 in any row
  /^([I-P]|A[A-F])0?\d{1,2}$|^[A-P]0?(1[3-9]|[2-4]\d)$/i.test(text(cell));

/** A row letter A-H on its own → its index (0 = A) */
export const rowLetter = (cell: Cell | undefined): number | null => {
  const value = text(cell).toUpperCase();
  return /^[A-H]$/.test(value) ? value.charCodeAt(0) - 65 : null;
};

/** An empty 8 × 12 plate */
export const emptyPlate = (): Plate =>
  Array.from({ length: 8 }, () => Array<number | null>(12).fill(null));

/** An empty 8 × 12 plate */
export const emptyLabelsPlate = (): LabelsPlate =>
  Array.from({ length: 8 }, () => Array<string | null>(12).fill(null));

export const countValues = (plate: Plate) =>
  plate.flat().filter((value) => value !== null).length;

/** The non-empty cells of a row, as text (numbers included), in order */
export const filledCells = (row: Cell[] | undefined): string[] =>
  (row ?? [])
    .map((cell) => (typeof cell === "number" ? String(cell) : text(cell)))
    .filter((value) => value !== "");

/** Excel stores times as a fraction of a day: 0.0127 → "0:18:18" */
export const formatDayFraction = (value: number) => {
  const seconds = Math.round(value * 24 * 3600);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};
