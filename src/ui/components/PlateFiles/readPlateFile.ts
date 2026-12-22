import { subtractPlate, type Plate } from "../PlateTable/plate";
import { readCustomTable } from "./parsing/customTable";
import type { PlateRead } from "./parsing/findPlates";
import { parsePlateFile, readSheets } from "./parsing/parsePlateFile";
import { CUSTOM_TABLE_ID } from "./readers";

export type PlateFile = {
  fileName: string;
  /** Full path on disk; just the file name outside Electron */
  filePath: string;
  /** Every 96-well plate found in the file, the raw reads first */
  reads: PlateRead[];
};

/** A file slot: the loaded file, which of its plates is in use and, when the
 *  experiment subtracts one, which is the reference (null: none) */
export type PlateSlot = {
  file: PlateFile;
  read: number;
  reference: number | null;
} | null;

/** The 8 × 12 plate in use in a slot, minus its reference: shown below the selectors and sent to
 *  the calculations screen. null until a file is loaded. */
export const plateOf = (slot: PlateSlot): Plate | null => {
  if (!slot) return null;
  const plate = slot.file.reads[slot.read]?.plate ?? null;
  if (!plate || slot.reference === null) return plate;
  return subtractPlate(plate, slot.file.reads[slot.reference].plate);
};

/** Reads a plate reader's export picked by the user, entirely in the renderer.
 *  `reader` is the selected model's id: a custom table has a fixed layout;
 *  any other reader's export is searched for every plate it has. */
export const readPlateFile = async (
  file: File,
  reader: string,
): Promise<PlateFile> => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const reads =
    reader === CUSTOM_TABLE_ID
      ? readCustomTable(readSheets(bytes))
      : parsePlateFile(bytes);
  const filePath = window.electron?.getPathForFile(file) || file.name;
  return { fileName: file.name, filePath, reads };
};
