import { describe, expect, it } from "vitest";
import { ASSAYS, findAssay } from "./assays";

describe("assays", () => {
  const MASS = ["µg/mL", "mg/mL"];
  // As in the README's table: suggested fit and units, the default one first
  const expected: [string, string, string[]][] = [
    ["bradford", "linear", MASS],
    ["bca", "quadratic", MASS],
    ["lowry", "quadratic", MASS],
    ["griess", "linear", ["µM"]],
    ["folin", "linear", MASS],
    ["dns", "linear", ["mg/mL", "µg/mL", "mM"]],
    ["god-pod", "linear", ["mg/dL", "mM"]],
    ["malachite-green", "linear", ["µM"]],
    ["tbars", "linear", ["µM"]],
  ];

  it.each(expected)("%s: suggests %s, in %j", (id, fit, units) => {
    const { curve } = findAssay(id)!;
    expect(curve.fitModels![0]).toBe(fit);
    expect(curve.units).toEqual(units);
  });

  it("has no other assays, and no repeated ids", () => {
    expect(ASSAYS.map((a) => a.id)).toEqual(expected.map(([id]) => id));
  });

  it("offers the four fits and a dilution factor in all of them", () => {
    for (const { curve } of ASSAYS) {
      expect([...curve.fitModels!].sort()).toEqual([
        "4pl",
        "linear",
        "loglog",
        "quadratic",
      ]);
      expect(curve.withDilution).toBe(true);
    }
  });

  it("gives results per gram only in Folin-Ciocalteu, whose units are per mL", () => {
    const perGram = ASSAYS.filter((a) => a.curve.withPerGram);
    expect(perGram.map((a) => a.id)).toEqual(["folin"]);
    for (const unit of perGram[0].curve.units!) expect(unit).toMatch(/\/mL$/);
  });

  it("doesn't find an unknown assay, or none", () => {
    expect(findAssay("elisa")).toBeUndefined();
    expect(findAssay("")).toBeUndefined();
    expect(findAssay(null)).toBeUndefined();
  });
});
