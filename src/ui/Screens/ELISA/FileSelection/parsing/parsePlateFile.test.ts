import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Plate } from "../../Calculations/types";
import { decodeText, parsePlateFile } from "./parsePlateFile";

// Synthetic files that show each shape the parser recognizes, so each one is
// tested even without the real exports in muestras_lectores/

const ROWS = "ABCDEFGH".split("");
const COLS = Array.from({ length: 12 }, (_, i) => i + 1);

/** A plate where each well's value says where it is: B3 → 0.203 */
const wellValue = (row: number, col: number) => (row + 1) / 10 + (col + 1) / 1000;
const knownPlate = (): Plate => ROWS.map((_, r) => COLS.map((_, c) => wellValue(r, c)));

const utf8 = (content: string) => new TextEncoder().encode(content);

/** UTF-16 LE, as SoftMax Pro writes it */
const utf16le = (content: string, bom = true) => {
  const bytes = new Uint8Array((bom ? 2 : 0) + content.length * 2);
  if (bom) bytes.set([0xff, 0xfe]);
  for (let i = 0; i < content.length; i++) {
    const code = content.charCodeAt(i);
    bytes[(bom ? 2 : 0) + i * 2] = code & 0xff;
    bytes[(bom ? 2 : 0) + i * 2 + 1] = code >> 8;
  }
  return bytes;
};

/** A grid with row letters: header "<corner>,1..12", then A-H */
const labeledGrid = (
  sep = ",",
  format = (value: number) => String(value),
  corner = "",
) =>
  [
    [corner, ...COLS].join(sep),
    ...ROWS.map((row, r) => [row, ...COLS.map((_, c) => format(wellValue(r, c)))].join(sep)),
  ].join("\n");

/** Our own example files, in test-data/ at the project root */
const testData = resolve(import.meta.dirname, "../../../../../../test-data");

describe("decodeText", () => {
  it("reads UTF-8, with or without BOM", () => {
    expect(decodeText(utf8("A,1"))).toBe("A,1");
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8("A,1")]))).toBe("A,1");
  });

  it("reads UTF-16 LE and BE by their BOM", () => {
    expect(decodeText(utf16le("Plate:\t1"))).toBe("Plate:\t1");
    expect(decodeText(new Uint8Array([0xfe, 0xff, 0x00, 0x41, 0x00, 0x31]))).toBe("A1");
  });

  it("recognizes UTF-16 LE without a BOM", () => {
    const content = "Plate:\tPlate01\t1.3\tPlateFormat\tEndpoint";
    expect(decodeText(utf16le(content, false))).toBe(content);
  });

  it("falls back to Windows-1252 when it isn't valid UTF-8", () => {
    // "Temperatura (°C)" as Excel saves a CSV on a Spanish Windows
    const bytes = new Uint8Array([...utf8("Temperatura ("), 0xb0, ...utf8("C)")]);
    expect(decodeText(bytes)).toBe("Temperatura (°C)");
  });
});

describe("parsePlateFile: grids", () => {
  it("reads a grid with row letters A-H", () => {
    const reads = parsePlateFile(utf8(labeledGrid()));
    expect(reads).toHaveLength(1);
    expect(reads[0].plate).toEqual(knownPlate());
    expect(reads[0].derived).toBe(false);
  });

  it("finds the grid below metadata rows (test-data/placa_1.csv)", () => {
    const content = readFileSync(resolve(testData, "placa_1.csv"), "utf-8");
    // Expected values read straight from the file's A-H lines
    const expected = content
      .split(/\r?\n/)
      .filter((line) => /^[A-H],/.test(line))
      .map((line) => line.split(",").slice(1, 13).map(Number));

    const reads = parsePlateFile(utf8(content));
    expect(reads).toHaveLength(1);
    expect(reads[0].plate).toEqual(expected);
  });

  it("reads semicolons and decimal commas (Excel in Spanish)", () => {
    const content = labeledGrid(";", (value) => String(value).replace(".", ","));
    expect(parsePlateFile(utf8(content))[0].plate).toEqual(knownPlate());
  });

  it("reads tab-separated UTF-16 text", () => {
    expect(parsePlateFile(utf16le(labeledGrid("\t")))[0].plate).toEqual(knownPlate());
  });

  it("reads a text file that starts with Tecan's '<>' corner", () => {
    // SheetJS takes text starting with "<" for HTML: this one used to find nothing
    for (const sep of [",", ";", "\t"]) {
      const reads = parsePlateFile(utf8(labeledGrid(sep, String, "<>")));
      expect(reads).toHaveLength(1);
      expect(reads[0].plate).toEqual(knownPlate());
      // The corner isn't part of the label
      expect(reads[0].label).toBe("Placa");
    }
  });

  it("names a grid after the title above it", () => {
    const content = ["Results", "", labeledGrid()].join("\n");
    expect(parsePlateFile(utf8(content))[0].label).toBe("Results");
  });

  it("reads a grid without row letters when it has exactly 8 rows", () => {
    const content = [
      ["", ...COLS].join(","),
      ...ROWS.map((_, r) => ["", ...COLS.map((_, c) => wellValue(r, c))].join(",")),
    ].join("\n");
    expect(parsePlateFile(utf8(content))[0].plate).toEqual(knownPlate());
  });

  it("reads a partial plate (columns 1-6)", () => {
    const content = [
      ",1,2,3,4,5,6",
      ...ROWS.map((row, r) => [row, ...[0, 1, 2, 3, 4, 5].map((c) => wellValue(r, c))].join(",")),
    ].join("\n");
    const [read] = parsePlateFile(utf8(content));
    expect(read.plate[0].slice(0, 6)).toEqual([0, 1, 2, 3, 4, 5].map((c) => wellValue(0, c)));
    expect(read.plate[0].slice(6)).toEqual(Array(6).fill(null));
  });

  it("turns readers' special values into empty wells", () => {
    const content = labeledGrid().replace(String(wellValue(0, 0)), "OVRFLW");
    const [read] = parsePlateFile(utf8(content));
    expect(read.plate[0][0]).toBeNull();
    expect(read.plate[0][1]).toBe(wellValue(0, 1));
  });

  it("puts tables the software computed after the raw read", () => {
    const content = ["Blank Read 1:450", labeledGrid(), "", "Read 1:450", labeledGrid()].join("\n");
    const reads = parsePlateFile(utf8(content));
    expect(reads.map((read) => [read.label, read.derived])).toEqual([
      ["Read 1:450", false],
      ["Blank Read 1:450", true],
    ]);
  });

  it("numbers reads with the same label", () => {
    const content = ["Results", labeledGrid(), "", "Results", labeledGrid()].join("\n");
    expect(parsePlateFile(utf8(content)).map((read) => read.label)).toEqual([
      "Results",
      "Results (2)",
    ]);
  });
});

describe("parsePlateFile: well lists", () => {
  const wells = ROWS.flatMap((row, r) => COLS.map((col, c) => ({ name: `${row}${col}`, r, c })));

  it("reads a column of well names with the values beside it", () => {
    const content = ["Well,Value", ...wells.map((w) => `${w.name},${wellValue(w.r, w.c)}`)].join("\n");
    const reads = parsePlateFile(utf8(content));
    expect(reads).toHaveLength(1);
    expect(reads[0].label).toBe("Value");
    expect(reads[0].plate).toEqual(knownPlate());
  });

  it("reads a row of well names with one read per row (kinetics)", () => {
    const header = ["Time", ...wells.map((w) => w.name)].join(",");
    const row = (time: number, offset: number) =>
      [time, ...wells.map((w) => wellValue(w.r, w.c) + offset)].join(",");
    const content = [header, row(0, 0), row(60, 1), row(120, 2)].join("\n");

    const reads = parsePlateFile(utf8(content));
    expect(reads.map((read) => read.label)).toEqual(["Time 0", "Time 60", "Time 120"]);
    expect(reads[0].plate).toEqual(knownPlate());
    expect(reads[2].plate[7][11]).toBeCloseTo(wellValue(7, 11) + 2);
  });

  it("ignores 384-well plates", () => {
    const rows384 = "ABCDEFGHIJKLMNOP".split("");
    const content = [
      "Well,Value",
      ...rows384.flatMap((row) => Array.from({ length: 24 }, (_, c) => `${row}${c + 1},0.5`)),
    ].join("\n");
    expect(parsePlateFile(utf8(content))).toEqual([]);
  });
});

describe("parsePlateFile: nothing to read", () => {
  it("finds no plates in a file without one", () => {
    expect(parsePlateFile(utf8("Plate reader,Test\nDate,2026-12-21\n"))).toEqual([]);
    expect(parsePlateFile(utf8(""))).toEqual([]);
  });
});
