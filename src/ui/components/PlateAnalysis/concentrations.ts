import { isSameWell } from "../PlateTable/plate";
import type { Standard, Well } from "./types";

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
