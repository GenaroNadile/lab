import { describe, expect, it } from "vitest";
import { createEmptyPlate, subtractPlate, withWell } from "./plate";

describe("subtractPlate", () => {
  it("subtracts well by well, without float noise", () => {
    const plate = withWell(createEmptyPlate(), { row: 1, col: 2 }, "1.1");
    const reference = withWell(createEmptyPlate(), { row: 1, col: 2 }, "0.2");
    expect(subtractPlate(plate, reference)[1][2]).toBe(0.9);
  });

  it("keeps negative results", () => {
    const plate = withWell(createEmptyPlate(), { row: 0, col: 0 }, "0.1");
    const reference = withWell(createEmptyPlate(), { row: 0, col: 0 }, "0.3");
    expect(subtractPlate(plate, reference)[0][0]).toBe(-0.2);
  });

  it("leaves a well empty when either plate has no value there", () => {
    const plate = withWell(createEmptyPlate(), { row: 0, col: 0 }, "1");
    expect(subtractPlate(plate, createEmptyPlate())[0][0]).toBeNull();
    expect(subtractPlate(createEmptyPlate(), plate)[0][0]).toBeNull();
  });
});
