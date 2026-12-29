import { describe, expect, it } from "vitest";
import { createEmptyPlate, withWell } from "../PlateTable/plate";
import { standardCurvePoints, standardReadings } from "./curvePoints";

const A1 = { row: 0, col: 0 };
const B1 = { row: 1, col: 0 };
const C1 = { row: 2, col: 0 };

/** A1 = 0.1, B1 = 0.5; the rest is empty */
const plate = withWell(withWell(createEmptyPlate(), A1, "0.1"), B1, "0.5");

describe("standardReadings", () => {
  it("subtracts the blanks average from every standard", () => {
    const readings = standardReadings(
      [
        { well: A1, concentration: 5 },
        { well: B1, concentration: 10 },
      ],
      plate,
      0.2,
    );
    expect(readings.map((r) => r.concentration)).toEqual([5, 10]);
    // One below the blanks stays negative
    expect(readings[0].value).toBeCloseTo(-0.1, 9);
    expect(readings[1].value).toBeCloseTo(0.3, 9);
  });

  it("leaves out standards without a concentration or a value", () => {
    const standards = [
      { well: A1, concentration: null },
      { well: B1, concentration: 10 },
      { well: C1, concentration: 20 },
    ];
    expect(standardReadings(standards, plate, 0)).toEqual([
      { concentration: 10, value: 0.5 },
    ]);
  });

  it("keeps a concentration of 0 and a reading of 0", () => {
    const withZero = withWell(plate, C1, "0");
    const standards = [
      { well: A1, concentration: 0 },
      { well: C1, concentration: 5 },
    ];
    expect(standardReadings(standards, withZero, 0)).toEqual([
      { concentration: 0, value: 0.1 },
      { concentration: 5, value: 0 },
    ]);
  });
});

describe("standardCurvePoints", () => {
  it("joins the replicates of a concentration, with their mean and SD", () => {
    const points = standardCurvePoints([
      { concentration: 5, value: 1 },
      { concentration: 10, value: 7 },
      { concentration: 5, value: 2 },
      { concentration: 5, value: 6 },
    ]);
    expect(points).toHaveLength(2);
    expect(points[0]).toMatchObject({ concentration: 5, mean: 3, replicates: 3 });
    // Sample SD (n − 1): √((4 + 1 + 9) / 2)
    expect(points[0].sd).toBeCloseTo(Math.sqrt(7), 9);
  });

  it("has an SD of 0 with a single well", () => {
    expect(standardCurvePoints([{ concentration: 5, value: 1 }])).toEqual([
      { concentration: 5, mean: 1, sd: 0, replicates: 1 },
    ]);
  });

  it("goes from the lowest to the highest concentration", () => {
    // As text, 1000 and 200 would go before 30
    const points = standardCurvePoints(
      [200, 0, 1000, 30].map((concentration) => ({ concentration, value: 1 })),
    );
    expect(points.map((p) => p.concentration)).toEqual([0, 30, 200, 1000]);
  });
});
