import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Cell, Sheet } from "./cells";
import { PlateFormatError, readCustomTable } from "./customTable";
import { readSheets } from "./parsePlateFile";

/** Our own example files, in test-data/ at the project root */
const testData = resolve(import.meta.dirname, "../../../../../../test-data");
const testFile = (name: string) => new Uint8Array(readFileSync(resolve(testData, name)));

const ROWS = "ABCDEFGH".split("");
const COLS = Array.from({ length: 12 }, (_, i) => i + 1);

/** A sheet with the expected layout; B3 holds 0.203 and so on */
const validRows = (): Cell[][] => [
  [null, ...COLS],
  ...ROWS.map((row, r) => [row, ...COLS.map((_, c) => (r + 1) / 10 + (c + 1) / 1000)]),
];
const sheet = (rows: Cell[][], name = "Sheet1"): Sheet => ({ name, rows });

/** The error message readCustomTable throws for these rows */
const errorFor = (rows: Cell[][]) => {
  try {
    readCustomTable([sheet(rows)]);
  } catch (e) {
    expect(e).toBeInstanceOf(PlateFormatError);
    return (e as Error).message;
  }
  throw new Error("readCustomTable didn't throw");
};

describe("readCustomTable: test-data/tabla custom", () => {
  // Both files hold 1.00 in every well, plus a stray "null" in Z2 that must be ignored
  const allOnes = ROWS.map(() => COLS.map(() => 1));

  it("reads the .csv", () => {
    const reads = readCustomTable(readSheets(testFile("tabla custom.csv")));
    expect(reads).toHaveLength(1);
    expect(reads[0].plate).toEqual(allOnes);
    expect(reads[0].derived).toBe(false);
  });

  it("reads the .xlsx (its second sheet only has a picture)", () => {
    const reads = readCustomTable(readSheets(testFile("tabla custom.xlsx")));
    expect(reads).toHaveLength(1);
    expect(reads[0].plate).toEqual(allOnes);
  });
});

describe("readCustomTable: layout", () => {
  it("reads B2:M9 into the plate", () => {
    const [read] = readCustomTable([sheet(validRows(), "Datos")]);
    expect(read.label).toBe("Datos");
    expect(read.plate[0][0]).toBeCloseTo(0.101);
    expect(read.plate[1][2]).toBeCloseTo(0.203);
    expect(read.plate[7][11]).toBeCloseTo(0.812);
  });

  it("reads numbers as text, with decimal commas (CSV)", () => {
    const rows = validRows().map((row, r) =>
      r === 0 ? row.map((cell) => (cell === null ? null : String(cell))) : row.map((cell) =>
        typeof cell === "number" ? String(cell).replace(".", ",") : cell,
      ),
    );
    expect(readCustomTable([sheet(rows)])[0].plate[1][2]).toBeCloseTo(0.203);
  });

  it("leaves empty cells as empty wells", () => {
    const rows = validRows();
    rows[1][1] = null;
    rows[8][12] = "  ";
    const [read] = readCustomTable([sheet(rows)]);
    expect(read.plate[0][0]).toBeNull();
    expect(read.plate[7][11]).toBeNull();
    expect(read.plate[0][1]).toBeCloseTo(0.102);
  });

  it("ignores what's right of M or below row 9", () => {
    const rows = validRows();
    rows[1].push("nota", "null");
    rows.push(["I", 99], ["Promedio", 1]);
    expect(readCustomTable([sheet(rows)])[0].plate).toEqual(
      readCustomTable([sheet(validRows())])[0].plate,
    );
  });

  it("skips empty sheets before the table", () => {
    const reads = readCustomTable([sheet([[null], []], "Vacía"), sheet(validRows(), "Datos")]);
    expect(reads[0].label).toBe("Datos");
  });
});

describe("readCustomTable: errors", () => {
  it("rejects an empty file", () => {
    expect(errorFor([])).toBe("El archivo está vacío.");
    expect(() => readCustomTable([])).toThrow(PlateFormatError);
  });

  it("says which column number is missing", () => {
    const rows = validRows();
    rows[0][5] = 6;
    expect(errorFor(rows)).toBe("Se esperaba el número de columna 5 en F1.");
  });

  it("requires the table to start at A1", () => {
    const shifted = [[], ...validRows()];
    expect(errorFor(shifted)).toBe("Se esperaba el número de columna 1 en B1.");
  });

  it("says which row letter is missing", () => {
    const rows = validRows();
    rows[3][0] = "X";
    expect(errorFor(rows)).toBe("Se esperaba la fila C en A4.");
  });

  it("rejects a plate with fewer than 8 rows", () => {
    expect(errorFor(validRows().slice(0, 8))).toBe("Se esperaba la fila H en A9.");
  });

  it("rejects text in a well, saying where", () => {
    const rows = validRows();
    rows[2][3] = "abc";
    expect(errorFor(rows)).toBe('El valor de D3 ("abc") no es un número.');
  });
});
