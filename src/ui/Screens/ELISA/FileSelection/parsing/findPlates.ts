import type { Plate } from "../../Calculations/types";
import {
  type Cell,
  type Sheet,
  type WellPosition,
  countValues,
  emptyPlate,
  filledCells,
  formatDayFraction,
  isLargePlateWell,
  rowLetter,
  text,
  toNumber,
  wellPosition,
} from "./cells";

/** One 8 × 12 set of values found in a file: a read, a wavelength, a time
 *  point, or a table the reader's software computed from them */
export type PlateRead = {
  /** What it is, in the file's own words, e.g. "Results · 630nmAbsRead:630" */
  label: string;
  plate: Plate;
  /** Computed by the reader's software (blank-subtracted values,
   *  concentrations, dilutions, curve fits…) rather than read: these are
   *  listed after the reads themselves */
  derived: boolean;
};

/** Labels of tables the software computed: they go last, so the default
 *  choice (the first one) is the raw read */
const DERIVED =
  /layout|conc|dil|standard|curve|fit|residual|\bcv\b|cv%|\bsd\b|average|mean|blank|ratio|well id|max v|lagtime|r-squared|r²|slope|onset/i;

/** Columns of a well list that hold something other than a reading */
const NOT_A_READING =
  /^(plate|repeat|time|tiempo|t°|temp|cycle|well|type|content|sample|barcode|group|id)\b/i;

/** Rows above a table that only say when or at what temperature it was read */
const NOT_A_TITLE = /^(start time|end time|temperature|date|time)\b/i;

type Found = {
  parts: string[];
  plate: Plate;
  sheet: number;
  row: number;
};

/** Reads every 96-well plate it can recognize in the sheets.
 *
 *  Each reader's software exports differently, but the plates come in one of
 *  three shapes, so it looks for those rather than for a specific brand:
 *  - a grid: column numbers 1-12 as a header, with or without row letters
 *    A-H (Gen5, SkanIt, i-control, Spark, BMG, EnVision, Kaleido, SoftMax Pro)
 *  - a column of well names (A1, A01…) with the values beside it (Magellan,
 *    VICTOR, i-control kinetics, SkanIt curve tables)
 *  - a row of well names with one read per row below it (Gen5 kinetics, BMG
 *    tables)
 *  Plates of 384 or 1536 wells are left out. */
export const findPlates = (sheets: Sheet[]): PlateRead[] => {
  const found: Found[] = [];

  sheets.forEach((sheet, index) => {
    const titles = new Map<number, string>(); // rows used by a table → its title
    const add = (parts: string[], plate: Plate, row: number) => {
      if (countValues(plate) === 0) return;
      const sheetName = sheets.length > 1 ? [sheet.name] : [];
      found.push({ parts: [...sheetName, ...parts], plate, sheet: index, row });
    };

    findGrids(sheet.rows, titles, add);
    findWellRows(sheet.rows, titles, add);
    findWellColumns(sheet.rows, titles, add);
  });

  const reads = found
    .map((item, order) => {
      const label = item.parts.filter((part) => part !== "").join(" · ");
      return { ...item, order, label, derived: DERIVED.test(label) };
    })
    .sort(
      (a, b) =>
        Number(a.derived) - Number(b.derived) ||
        a.sheet - b.sheet ||
        a.row - b.row ||
        a.order - b.order,
    );

  return numberRepeatedLabels(reads);
};

/** Two reads with the same label (e.g. the same read on two plates) get a
 *  number: "Results for A450", "Results for A450 (2)"… */
export const numberRepeatedLabels = (
  reads: { label: string; plate: Plate; derived: boolean }[],
): PlateRead[] => {
  const seen = new Map<string, number>();
  return reads.map(({ label, plate, derived }) => {
    const base = label || "Placa";
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { label: n > 1 ? `${base} (${n})` : base, plate, derived };
  });
};

type Add = (parts: string[], plate: Plate, row: number) => void;

/** The heading of a table that starts at `row`: the closest line above it with
 *  a single text cell ("Results", "4. Raw Data (480-14/520-30)", "Label: OD600_1"),
 *  skipping lines like "Start Time:" or "Temperature: 30 °C". A table right
 *  below another one shares its heading (e.g. SoftMax Pro's raw and reduced grids). */
const titleAbove = (rows: Cell[][], row: number, titles: Map<number, string>) => {
  for (let r = row - 1; r >= Math.max(0, row - 25); r--) {
    const title = titles.get(r);
    if (title !== undefined) return title;

    const cells = filledCells(rows[r]);
    if (cells.length === 0) continue;
    // SoftMax Pro: "Plate:  Plate01  1.3  PlateFormat  Endpoint…"
    if (text(rows[r][0]) === "Plate:" && cells.length > 1) return cells[1];
    if (cells.length !== 1) continue;

    const [heading] = cells;
    if (NOT_A_TITLE.test(heading) || heading.endsWith(":")) continue;
    if (toNumber(heading) !== null) continue;
    return heading;
  }
  return "";
};

const markUsed = (
  titles: Map<number, string>,
  from: number,
  to: number,
  title: string,
) => {
  for (let r = from; r <= to; r++) titles.set(r, title);
};

// ─── Grids: a header with the column numbers, a row per plate row ───────────

/** Column numbers starting at `start`: consecutive whole numbers within 1-12,
 *  at least two of them. A partial plate may have fewer than 12 (e.g. 1-9). */
const columnHeader = (row: Cell[], start: number): number[] | null => {
  const first = toNumber(row[start]);
  if (first === null || !Number.isInteger(first) || first < 1 || first > 12)
    return null;
  // It has to be where the numbers start, not somewhere in the middle
  if (start > 0 && toNumber(row[start - 1]) === first - 1) return null;

  const columns = [first];
  while (toNumber(row[start + columns.length]) === first + columns.length)
    columns.push(first + columns.length);

  const last = columns[columns.length - 1];
  return columns.length >= 2 && last <= 12 ? columns : null;
};

const hasNumbers = (row: Cell[] | undefined, start: number, count: number) =>
  (row ?? []).slice(start, start + count).some((cell) => toNumber(cell) !== null);

const findGrids = (rows: Cell[][], titles: Map<number, string>, add: Add) => {
  for (let h = 0; h < rows.length; h++) {
    if (titles.has(h)) continue;
    for (let start = 0; start < rows[h].length; start++) {
      const columns = columnHeader(rows[h], start);
      if (!columns) continue;

      const end =
        readLabeledGrid(rows, h, start, columns, titles, add) ??
        readUnlabeledGrid(rows, h, start, columns, titles, add);
      if (end !== null) {
        h = end; // carry on below the grid
        break;
      }
    }
  }
};

/** A grid whose rows start with their letter: "A", "B"… Some exports (Gen5)
 *  put several values per well, one below the other: the row with the letter
 *  and unlabeled rows under it, each named at its right end. Each of those
 *  becomes a separate plate. Returns the grid's last row, or null if there
 *  are no row letters. */
const readLabeledGrid = (
  rows: Cell[][],
  header: number,
  start: number,
  columns: number[],
  titles: Map<number, string>,
  add: Add,
): number | null => {
  const labelCol = start - 1;
  if (labelCol < 0 || rowLetter(rows[header + 1]?.[labelCol]) === null)
    return null;

  const plates: Plate[] = [];
  const names: string[] = [];
  let letter = -1;
  let sub = 0;
  let r = header + 1;

  for (; r < rows.length; r++) {
    const row = rows[r];
    const rowLabel = rowLetter(row[labelCol]);
    if (rowLabel !== null) {
      if (rowLabel <= letter) break; // a new grid starts
      letter = rowLabel;
      sub = 0;
    } else if (
      text(row[labelCol]) === "" &&
      hasNumbers(row, start, columns.length) &&
      !columnHeader(row, start)
    ) {
      sub++;
    } else {
      break;
    }

    plates[sub] ??= emptyPlate();
    names[sub] ??= text(row[start + columns.length]);
    columns.forEach((column, i) => {
      plates[sub][letter][column - 1] = toNumber(row[start + i]);
    });
  }

  const last = r - 1;
  const title = titleAbove(rows, header, titles);
  const corner = text(rows[header][labelCol]);
  plates.forEach((plate, i) =>
    add([title, corner === "<>" ? "" : corner, names[i]], plate, header),
  );
  markUsed(titles, header, last, title);
  return last;
};

/** A grid without row letters (SoftMax Pro): exactly 8 rows of values under
 *  the header, so they can only be A-H. Returns its last row, or null. */
const readUnlabeledGrid = (
  rows: Cell[][],
  header: number,
  start: number,
  columns: number[],
  titles: Map<number, string>,
  add: Add,
): number | null => {
  const isPlateRow = (r: number) => {
    const row = rows[r];
    if (!row || !hasNumbers(row, start, columns.length)) return false;
    if (columnHeader(row, start)) return false;
    // Whatever is left of the values (a temperature, "NaN") can't be a label
    // like "Time [s]" or "A1": that would be some other kind of table
    const left = start > 0 ? row[start - 1] : null;
    return (
      text(left) === "" || toNumber(left) !== null || /^nan$/i.test(text(left))
    );
  };

  for (let i = 1; i <= 8; i++) if (!isPlateRow(header + i)) return null;
  if (isPlateRow(header + 9)) return null; // more than 8 rows: a bigger plate

  const plate = emptyPlate();
  for (let i = 0; i < 8; i++)
    columns.forEach((column, j) => {
      plate[i][column - 1] = toNumber(rows[header + 1 + i][start + j]);
    });

  const last = header + 8;
  const title = titleAbove(rows, header, titles);
  add([title], plate, header);
  markUsed(titles, header, last, title);
  return last;
};

// ─── A row of well names, one read per row below ─────────────────────────────

/** A cell that names a read, with its column's header if it's a number:
 *  "Time 0:18:18", "Cycle Nr. 3", or the cell's own text */
const describeCell = (value: Cell, header: string) => {
  const number = toNumber(value);
  if (number === null) return text(value);
  // A plain "Time" column in Excel holds a fraction of a day; "Time [s]" doesn't
  const shown =
    typeof value === "number" && /^(time|tiempo)$/i.test(header) && number < 1
      ? formatDayFraction(number)
      : typeof value === "number"
        ? String(value)
        : text(value);
  return header ? `${header} ${shown}` : shown;
};

const findWellRows = (rows: Cell[][], titles: Map<number, string>, add: Add) => {
  for (let h = 0; h < rows.length; h++) {
    if (titles.has(h)) continue;
    const header = rows[h];
    if (header.some(isLargePlateWell)) continue;

    const wells: { col: number; well: WellPosition }[] = [];
    header.forEach((cell, col) => {
      const well = wellPosition(cell);
      if (well) wells.push({ col, well });
    });
    if (wells.length < 4) continue;

    // Columns left of the wells name each row: "Raw Data (480-14/520-30)", or
    // its time and temperature in a kinetic read
    const labelCols = [...Array(wells[0].col).keys()].filter(
      (col) => !/^(t°|temp)/i.test(text(header[col])),
    );
    const title = titleAbove(rows, h, titles);

    let r = h + 1;
    for (; r < rows.length; r++) {
      const row = rows[r];
      if (filledCells(row).length === 0) break;
      if (row.some((cell) => wellPosition(cell))) break; // another header

      const plate = emptyPlate();
      wells.forEach(({ col, well }) => {
        plate[well.row][well.col] = toNumber(row[col]);
      });
      if (countValues(plate) < Math.max(1, wells.length / 2)) continue;

      const names = labelCols.map((col) =>
        describeCell(row[col], text(header[col])),
      );
      add([title, ...names], plate, r);
    }

    markUsed(titles, h, r - 1, title);
    h = r - 1;
  }
};

// ─── A column of well names, the values beside it ────────────────────────────

const findWellColumns = (
  rows: Cell[][],
  titles: Map<number, string>,
  add: Add,
) => {
  const width = Math.max(0, ...rows.map((row) => row.length));

  for (let col = 0; col < width; col++) {
    const column = rows.map((row) => row[col]);
    if (column.some(isLargePlateWell)) continue;

    // The rows with a well name, split into plates where a well comes back
    // (the next plate) or after a long gap (another table)
    const groups: { row: number; well: WellPosition }[][] = [];
    let current: { row: number; well: WellPosition }[] = [];
    let seen = new Set<string>();
    column.forEach((cell, row) => {
      const well = wellPosition(cell);
      if (!well || titles.has(row)) return;
      const key = `${well.row}-${well.col}`;
      const lastRow = current[current.length - 1]?.row ?? row;
      if (seen.has(key) || row - lastRow > 4) {
        groups.push(current);
        current = [];
        seen = new Set();
      }
      current.push({ row, well });
      seen.add(key);
    });
    groups.push(current);

    // Fewer than 8 wells is a per-sample summary (SoftMax Pro groups), not a plate
    const plates = groups.filter((group) => group.length >= 8);

    // Header rows right above a plate's first well: column names ("Well",
    // "Raw data"…), or for a kinetic read its cycle number, time and
    // temperature. They're named in the well column itself; a plate with no
    // header of its own (VICTOR: plates one after the other) uses the last one.
    const headersAbove = (first: number) => {
      const headers: number[] = [];
      for (let r = first - 1; r >= 0 && headers.length < 4; r--) {
        const name = text(rows[r][col]);
        // A summary row between the header and the wells (SkanIt: "Average")
        if (/^(average|mean|sd|cv)\b/i.test(name)) continue;
        if (titles.has(r) || filledCells(rows[r]).length < 2) break;
        if (name === "" || wellPosition(name)) break;
        headers.unshift(r);
      }
      return headers;
    };

    const found = plates.map((group) => {
      const own = headersAbove(group[0].row);
      return { group, own, first: own[0] ?? group[0].row };
    });
    // Each plate's title, read before marking any of them as used
    const titlesFound = found.map(({ first }) => titleAbove(rows, first, titles));

    let headers: number[] = [];
    found.forEach(({ group, own, first }, i) => {
      if (own.length > 0) headers = own;
      const title = titlesFound[i];
      // "Placa 1, 2…" only among plates of the same kind (same title)
      const sameTitle = titlesFound.filter((t) => t === title).length;
      const number = titlesFound.slice(0, i + 1).filter((t) => t === title).length;
      const plateName = sameTitle > 1 ? `Placa ${number}` : "";

      for (let c = 0; c < width; c++) {
        if (c === col) continue;

        const parts: string[] = [];
        let skip = false;
        for (const r of headers) {
          const name = text(rows[r][col]); // e.g. "Time [s]", or "Well"
          const value = rows[r][c];
          if (toNumber(value) !== null) {
            if (!/temp/i.test(name)) parts.push(describeCell(value, name));
          } else if (text(value)) {
            if (NOT_A_READING.test(text(value))) skip = true;
            parts.push(text(value));
          }
        }
        if (skip) continue;

        const plate = emptyPlate();
        group.forEach(({ row, well }) => {
          plate[well.row][well.col] = toNumber(rows[row][c]);
        });
        if (countValues(plate) < Math.max(1, group.length / 2)) continue;

        add([title, plateName, ...parts], plate, first);
      }

      markUsed(titles, first, group[group.length - 1].row, title);
    });
  }
};
