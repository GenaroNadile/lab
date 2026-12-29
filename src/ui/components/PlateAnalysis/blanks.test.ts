import { describe, expect, it } from "vitest";
import { createEmptyPlate, withWell } from "../PlateTable/plate";
import { filledBlanks, hasValue, markBlank } from "./blanks";

const A1 = { row: 0, col: 0 };
const B1 = { row: 1, col: 0 };

/** A1 = 0.1 and B1 = 0.2; the rest is empty */
const plate = withWell(withWell(createEmptyPlate(), A1, "0.1"), B1, "0.2");

describe("marking a blank", () => {
  it("adds a well with a value", () => {
    expect(markBlank([A1], B1, plate)).toEqual([A1, B1]);
  });

  it("doesn't add an empty well", () => {
    expect(markBlank([A1], { row: 2, col: 0 }, plate)).toEqual([A1]);
  });

  it("takes a reading of 0 as a value", () => {
    const withZero = withWell(plate, A1, "0");
    expect(hasValue(withZero, A1)).toBe(true);
    expect(markBlank([], A1, withZero)).toEqual([A1]);
  });

  it("doesn't add the same well twice", () => {
    expect(markBlank([A1], A1, plate)).toEqual([A1]);
  });
});

describe("a blank that becomes empty", () => {
  it("stops being a blank, and the others stay", () => {
    const emptied = withWell(plate, A1, "");
    expect(filledBlanks([A1, B1], emptied)).toEqual([B1]);
  });

  it("stays a blank when its value changes, also to 0", () => {
    expect(filledBlanks([A1, B1], withWell(plate, A1, "0.3"))).toEqual([A1, B1]);
    expect(filledBlanks([A1, B1], withWell(plate, A1, "0"))).toEqual([A1, B1]);
  });

  it("leaves no blanks when the only one is emptied", () => {
    expect(filledBlanks([A1], withWell(plate, A1, ""))).toEqual([]);
  });
});
