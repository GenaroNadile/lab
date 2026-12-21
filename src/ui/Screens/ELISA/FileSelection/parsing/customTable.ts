import { type Sheet, emptyPlate, rowLetter, text, toNumber } from "./cells";
import type { PlateRead } from "./findPlates";

/** A file that doesn't follow the expected layout. Its message is meant for
 *  the user, so the file picker shows it as it is. */
export class PlateFormatError extends Error {}

/** Spreadsheet address of a cell, for error messages: (0, 1) → "B1" */
const address = (row: number, col: number) =>
  `${String.fromCharCode(65 + col)}${row + 1}`;

const hasData = (sheet: Sheet) =>
  sheet.rows.some((row) =>
    row.some((cell) => typeof cell === "number" || text(cell) !== ""),
  );

/** Reads a table made by hand, with a fixed layout (test-data/tabla custom):
 *
 *        1    2   …  12
 *    A  0.1  0.2  …  …
 *    …
 *    H   …    …   …  …
 *
 *  Column numbers 1-12 in B1:M1, row letters A-H in A2:A9, values in B2:M9.
 *  Anything to the right or below is ignored. Empty cells are empty wells.
 *  Uses the first sheet with data (a CSV has only one). */
export const readCustomTable = (sheets: Sheet[]): PlateRead[] => {
  const sheet = sheets.find(hasData);
  if (!sheet) throw new PlateFormatError("El archivo está vacío.");
  const { rows } = sheet;

  for (let col = 1; col <= 12; col++) {
    if (toNumber(rows[0]?.[col]) !== col)
      throw new PlateFormatError(
        `Se esperaba el número de columna ${col} en ${address(0, col)}.`,
      );
  }

  for (let row = 0; row < 8; row++) {
    if (rowLetter(rows[row + 1]?.[0]) !== row)
      throw new PlateFormatError(
        `Se esperaba la fila ${String.fromCharCode(65 + row)} en ${address(row + 1, 0)}.`,
      );
  }

  const plate = emptyPlate();
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 12; col++) {
      const cell = rows[row + 1]?.[col + 1];
      const value = toNumber(cell);
      // Typed by hand: text in a well is a mistake, not an "OVRFLW"
      if (value === null && text(cell) !== "")
        throw new PlateFormatError(
          `El valor de ${address(row + 1, col + 1)} ("${text(cell)}") no es un número.`,
        );
      plate[row][col] = value;
    }
  }

  return [{ label: sheet.name, plate, derived: false }];
};
