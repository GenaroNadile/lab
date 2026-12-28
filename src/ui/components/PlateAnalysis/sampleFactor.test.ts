import { describe, expect, it } from "vitest";
import { sampleFactor } from "./sampleFactor";

const folin = { withDilution: true, withPerGram: true };

describe("sampleFactor", () => {
  it("is 1 when the experiment has no fields", () => {
    expect(sampleFactor({ dilution: "10", volume: "5", mass: "2" }, {})).toEqual({
      factor: 1,
      perGram: false,
    });
  });

  it("is the dilution while volume and mass are empty", () => {
    expect(sampleFactor({ dilution: "10", volume: "", mass: "" }, folin)).toEqual({
      factor: 10,
      perGram: false,
    });
  });

  it("gives the result per gram with volume and mass", () => {
    // 1:10 dilution of 25 mL of extract from 0.5 g: 10 × 25 / 0.5
    expect(sampleFactor({ dilution: "10", volume: "25", mass: "0.5" }, folin)).toEqual({
      factor: 500,
      perGram: true,
    });
  });

  it("gives no factor while a field is missing or not above 0", () => {
    for (const inputs of [
      { dilution: "", volume: "", mass: "" },
      { dilution: "0", volume: "", mass: "" },
      { dilution: "10", volume: "25", mass: "" },
      { dilution: "10", volume: "", mass: "0.5" },
      { dilution: "10", volume: "25", mass: "0" },
      { dilution: "-1", volume: "25", mass: "0.5" },
    ]) {
      expect(sampleFactor(inputs, folin).factor).toBeNull();
    }
  });

  it("replaces the general dilution with the well's own", () => {
    const inputs = { dilution: "10", volume: "", mass: "" };
    expect(sampleFactor(inputs, folin, 100).factor).toBe(100);
    expect(sampleFactor({ ...inputs, dilution: "" }, folin, 100).factor).toBe(100);
    // Also without the general field, as in ELISA
    expect(sampleFactor(inputs, {}, 100).factor).toBe(100);
  });

  it("applies volume and mass to the well's own dilution", () => {
    expect(
      sampleFactor({ dilution: "10", volume: "25", mass: "0.5" }, folin, 100),
    ).toEqual({ factor: 5000, perGram: true });
  });
});
