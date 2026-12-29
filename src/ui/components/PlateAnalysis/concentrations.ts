import { isSameWell } from "../PlateTable/plate";
import type { Standard, Well } from "./types";

/** The standards with one's concentration changed to what was typed ("" clears
 *  it). A concentration can't be negative: the standard keeps the one it had */
export const withConcentration = (
  standards: Standard[],
  well: Well,
  input: string,
): Standard[] =>
  Number(input) < 0
    ? standards
    : standards.map((s) =>
        isSameWell(s.well, well)
          ? { ...s, concentration: input === "" ? null : Number(input) }
          : s,
      );
