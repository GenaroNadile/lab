import { read, utils, type WorkBook } from "xlsx";
import type { Cell, Sheet } from "./cells";
import { findPlates, type PlateRead } from "./findPlates";
import { isSoftMaxXml, readSoftMaxXml } from "./softMaxXml";

/** .xlsx and .ods are zip files; .xls is an OLE2 compound file */
const isBinaryWorkbook = (bytes: Uint8Array) =>
  (bytes[0] === 0x50 && bytes[1] === 0x4b) || // "PK"
  (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0);

/** Text exports come in many encodings: SoftMax Pro writes UTF-16, others
 *  UTF-8 (with or without BOM) or Windows-1252 (Excel's "CSV" in Spanish) */
export const decodeText = (bytes: Uint8Array): string => {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);

  // UTF-16 without a BOM: every other byte is 0 in plain Latin text
  const sample = bytes.subarray(0, 400);
  const zeros = sample.filter((byte, i) => i % 2 === 1 && byte === 0).length;
  if (sample.length > 20 && zeros > sample.length / 4)
    return new TextDecoder("utf-16le").decode(bytes);

  try {
    // TextDecoder drops a UTF-8 BOM by itself
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
};

const toSheets = (workbook: WorkBook): Sheet[] =>
  workbook.SheetNames.map((name) => ({
    name,
    rows: utils.sheet_to_json<Cell[]>(workbook.Sheets[name], {
      header: 1, // an array per row, instead of objects keyed by the first row
      defval: null, // keep empty cells, so columns stay aligned
      blankrows: true, // blank lines separate tables in many exports
    }),
  }));

/** The sheets of any file the app accepts, except SoftMax Pro's .xml: a
 *  workbook's sheets, or the single sheet of a .csv or .txt */
export const readSheets = (bytes: Uint8Array): Sheet[] =>
  isBinaryWorkbook(bytes)
    ? toSheets(read(bytes))
    : readTextSheets(decodeText(bytes));

/** The single sheet of a .csv or .txt, with any separator */
const readTextSheets = (content: string): Sheet[] => {
  // SheetJS reads text that starts with "<" as HTML and finds no table in
  // it, which loses Tecan grids whose corner is "<>". An empty first line
  // avoids that; it only adds a blank row on top, which the parser skips.
  const safe = /^\s*</.test(content) ? `""\n${content}` : content;
  // raw: keep every cell as text, so "0,123" isn't taken for a thousands
  // separator; toNumber() reads both decimal commas and points
  return toSheets(read(safe, { type: "string", raw: true }));
};

/** Every 96-well plate in a reader's export: .xlsx, .xls, .ods, .csv, .txt
 *  (any separator and encoding) or SoftMax Pro's .xml.
 *  The first one is the best guess for the raw read. */
export const parsePlateFile = (bytes: Uint8Array): PlateRead[] => {
  if (isBinaryWorkbook(bytes)) return findPlates(toSheets(read(bytes)));

  const content = decodeText(bytes);
  if (isSoftMaxXml(content)) return readSoftMaxXml(content);

  return findPlates(readTextSheets(content));
};
