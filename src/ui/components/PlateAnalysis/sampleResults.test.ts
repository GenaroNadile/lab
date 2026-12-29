import { describe, expect, it } from "vitest";
import { createEmptyPlate, type LabelsPlate } from "../PlateTable/plate";
import { sampleGroups, wellResult, type SampleContext } from "./sampleResults";

type Sample = {
  row: number;
  col: number;
  value: number | null;
  label?: string;
  dilution?: number;
};

/** Absorbance − blanks = concentration / 10, for standards from 1 to 10 */
const setup = (samples: Sample[], changes: Partial<SampleContext> = {}) => {
  const plate = createEmptyPlate();
  const dilutions = createEmptyPlate();
  const labels: LabelsPlate = plate.map((row) => row.map(() => null));
  for (const { row, col, value, label, dilution } of samples) {
    plate[row][col] = value;
    labels[row][col] = label ?? null;
    dilutions[row][col] = dilution ?? null;
  }
  const context: SampleContext = {
    plate,
    dilutions,
    isSample: () => true,
    generalDilution: 1,
    factorOf: (dilution) => dilution ?? 1,
    blanksAverage: 0.1,
    fit: { inverse: (y) => (y < 0 ? null : y * 10) },
    range: { min: 1, max: 10 },
    ...changes,
  };
  return { context, labels };
};

const groupsOf = (samples: Sample[], changes?: Partial<SampleContext>) => {
  const { context, labels } = setup(samples, changes);
  return sampleGroups(context, labels);
};

const well = { row: 0, col: 0 };

describe("wellResult", () => {
  it("corrects for the dilution after checking the range", () => {
    const { context } = setup([{ ...well, value: 0.6, dilution: 100 }]);
    expect(wellResult(context, well)).toEqual({
      status: "ok",
      concentration: 500,
    });
  });

  it("marks a concentration outside the standards as extrapolated", () => {
    const { context } = setup([{ ...well, value: 2.1 }]);
    expect(wellResult(context, well)).toEqual({
      status: "extrapolated",
      concentration: 20,
    });
  });

  it("counts the lowest and highest standards as inside the range", () => {
    const status = (concentration: number) => {
      const { context } = setup([{ ...well, value: 1 }], {
        fit: { inverse: () => concentration },
      });
      return wellResult(context, well).status;
    };
    expect([1, 10].map(status)).toEqual(["ok", "ok"]);
    expect([0.999, 10.001].map(status)).toEqual([
      "extrapolated",
      "extrapolated",
    ]);
  });

  it("is invalid when the curve gives no concentration", () => {
    const { context } = setup([{ ...well, value: 0 }]);
    expect(wellResult(context, well).status).toBe("invalid");
  });

  it("is empty without a value, a sample or a factor", () => {
    const filled = [{ ...well, value: 0.6 }];
    for (const { context } of [
      setup([]),
      setup(filled, { isSample: () => false }),
      setup(filled, { factorOf: () => null }),
    ]) {
      expect(wellResult(context, well)).toEqual({ status: "empty" });
    }
  });
});

describe("sampleGroups", () => {
  it("averages the concentrations of the replicates", () => {
    const [group] = groupsOf([
      { row: 0, col: 0, value: 0.5, label: "M1", dilution: 10 },
      { row: 1, col: 0, value: 0.7, label: "M1", dilution: 10 },
    ]);
    expect(group).toMatchObject({ n: 2, dilution: 10, outOfRange: false });
    expect(group.meanAbsorbance).toBeCloseTo(0.5);
    expect(group.meanConcentration).toBeCloseTo(50);
    expect(group.sd).toBeCloseTo(Math.sqrt(200));
    expect(group.cv).toBeCloseTo((Math.sqrt(200) / 50) * 100);
  });

  it("averages concentrations, not absorbances, on a curve that bends", () => {
    const [group] = groupsOf(
      [
        { row: 0, col: 0, value: 1, label: "M1" },
        { row: 1, col: 0, value: 3, label: "M1" },
      ],
      { blanksAverage: 0, fit: { inverse: (y) => y ** 2 } },
    );
    expect(group.meanConcentration).toBe(5);
  });

  it("has no SD or CV with a single replicate", () => {
    const [group] = groupsOf([{ ...well, value: 0.6, label: "M1" }]);
    expect(group).toMatchObject({ n: 1, sd: null, cv: null });
  });

  it("leaves out empty wells, without marking the group", () => {
    const [group] = groupsOf([
      { row: 0, col: 0, value: 0.6, label: "M1" },
      { row: 1, col: 0, value: null, label: "M1" },
    ]);
    expect(group.wells).toHaveLength(2);
    expect(group).toMatchObject({ n: 1, outOfRange: false });
  });

  it("shows no averages when every replicate is empty", () => {
    const [group] = groupsOf([
      { row: 0, col: 0, value: null, label: "M1" },
      { row: 1, col: 0, value: null, label: "M1" },
    ]);
    expect(group).toMatchObject({
      n: 0,
      meanAbsorbance: null,
      meanConcentration: null,
      sd: null,
      cv: null,
      outOfRange: false,
    });
  });

  it("shows only the absorbance, and marks the group, when all are invalid", () => {
    const [group] = groupsOf([
      { row: 0, col: 0, value: 0, label: "M1" },
      { row: 1, col: 0, value: 0.05, label: "M1" },
    ]);
    expect(group).toMatchObject({
      n: 0,
      meanConcentration: null,
      sd: null,
      cv: null,
      outOfRange: true,
    });
    expect(group.meanAbsorbance).toBeCloseTo(-0.075);
  });

  it("has an SD but no CV when the mean is 0", () => {
    const [group] = groupsOf([
      { row: 0, col: 0, value: 0.1, label: "M1" },
      { row: 1, col: 0, value: 0.1, label: "M1" },
    ]);
    expect(group).toMatchObject({ meanConcentration: 0, sd: 0, cv: null });
  });

  it("averages extrapolated wells, leaves out invalid ones and marks both", () => {
    const [extrapolated, invalid] = groupsOf([
      { row: 0, col: 0, value: 0.6, label: "M1" },
      { row: 1, col: 0, value: 2.1, label: "M1" },
      { row: 0, col: 1, value: 0.6, label: "M2" },
      { row: 1, col: 1, value: 0, label: "M2" },
    ]);
    expect(extrapolated).toMatchObject({ n: 2, outOfRange: true });
    expect(extrapolated.meanConcentration).toBeCloseTo(12.5);
    expect(invalid).toMatchObject({ n: 1, outOfRange: true });
    expect(invalid.meanConcentration).toBeCloseTo(5);
  });

  it("leaves out unlabeled wells, and labeled blanks and standards", () => {
    const groups = groupsOf(
      [
        { row: 0, col: 0, value: 0.6 },
        { row: 1, col: 0, value: 0.6, label: "Blanco" },
        { row: 2, col: 0, value: 0.6, label: "M1" },
      ],
      { isSample: ({ row }) => row !== 1 },
    );
    expect(groups.map((g) => g.label)).toEqual(["M1"]);
  });

  it("groups a typed dilution with an equal general one", () => {
    const groups = groupsOf(
      [
        { row: 0, col: 0, value: 0.6, label: "M1" },
        { row: 1, col: 0, value: 0.6, label: "M1", dilution: 10 },
      ],
      { generalDilution: 10, factorOf: (dilution) => dilution ?? 10 },
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ n: 2, dilution: 10 });
  });

  it("puts a sample's dilutions together, from lowest", () => {
    const groups = groupsOf([
      { row: 0, col: 0, value: 0.6, label: "M1", dilution: 100 },
      { row: 1, col: 0, value: 0.6, label: "M2", dilution: 10 },
      { row: 2, col: 0, value: 0.6, label: "M1", dilution: 10 },
    ]);
    expect(groups.map((g) => [g.label, g.dilution])).toEqual([
      ["M1", 10],
      ["M1", 100],
      ["M2", 10],
    ]);
  });
});
