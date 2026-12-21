import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parsePlateFile } from "./parsePlateFile";

// Real exports from each reader's software, in muestras_lectores/. That folder
// isn't published (the files belong to other repositories, see its README),
// so these tests are skipped where it's missing.
//
// The expected values were checked against the files themselves. If a change
// to the parser alters them, check the file again before updating them here.

const samples = resolve(import.meta.dirname, "../../../../../../muestras_lectores");

type Expected = {
  file: string;
  /** How many plates the parser finds, and how many of them are computed tables */
  reads: number;
  derived: number;
  /** The first read: the one the app selects by default */
  label: string;
  A1: number;
  B3: number;
  H12: number | null;
};

const EXPECTED: Expected[] = [
  {
    file: "Agilent_BioTek_Gen5/endpoint_stdcurve_singleplate.txt",
    reads: 4,
    derived: 3,
    label: "Results · 630nmAbsRead:630",
    A1: 3.337,
    B3: 1.126,
    H12: 0.194,
  },
  {
    file: "Agilent_BioTek_Gen5/Gen5_SynergyH1_kinetic_OD_fluor.xlsx",
    reads: 98,
    derived: 8,
    label: "OD600:600 · Time 0:18:18",
    A1: 0.46,
    B3: 1.098,
    H12: 0.177,
  },
  {
    file: "BMG_SMART_Control/fluorescence_endpoint_example2.xlsx",
    reads: 7,
    derived: 5,
    label: "Microplate End point · 4. Raw Data (480-14/520-30)",
    A1: 8168026,
    B3: 2295053,
    H12: 15882,
  },
  {
    file: "MolecularDevices_SoftMaxPro/MD_SMP_absorbance_endpoint_example01.txt",
    reads: 4,
    derived: 0,
    label: "Plate01",
    A1: 3.41797666666667,
    B3: 1.12797666666667,
    H12: 2.68254658466667,
  },
  {
    file: "MolecularDevices_SoftMaxPro/spectramax-i3-sample-2.xml",
    reads: 16,
    derived: 0,
    label: "OD600 · 600 nm",
    A1: 0.0367,
    B3: 0.034,
    H12: 0.0337,
  },
  {
    file: "Revvity_EnVision/PE_Envision_absorbance_A450_example.csv",
    reads: 2,
    derived: 0,
    label: "Results for A450(1) - channel 1 (A)",
    A1: 0.15,
    B3: 0.11,
    H12: 0.095,
  },
  {
    file: "Revvity_Kaleido/absorbance_endpoint_single_plate_example_01.csv",
    reads: 1,
    derived: 0,
    label: "Results for ABS mono 1",
    A1: 2.2075694995298862,
    B3: 1.9378645820556875,
    H12: 0.04316096081934782,
  },
  {
    file: "Revvity_VICTOR3/victor3-sample.xls",
    reads: 115,
    derived: 0,
    label: "List ; Plates 1 - 58 · Placa 1 · OD600 (A)",
    A1: 0.041992472382760056,
    B3: 0.045841063565098705,
    H12: 0.04867675715963917,
  },
  {
    file: "Tecan_Infinite_i-control/Infinite200Pro_kinetic_OD_fluor.xlsx",
    reads: 420,
    derived: 0,
    label: "Sheet2 · OD · Cycle Nr. 1 · Time [s] 0",
    A1: 0.2554999887943268,
    B3: 0.27489998936653137,
    H12: 0.07620000094175339,
  },
  {
    // The workbook's sheets are saved in the order 2, 1, 3…
    file: "Tecan_Infinite_i-control/TestCase_Infinite500.xlsx",
    reads: 8,
    derived: 0,
    label: "2 · Label: OD600_1",
    A1: 0.0551999993622303,
    B3: 0.11710000038146973,
    H12: null,
  },
  {
    file: "Tecan_Magellan/SLA01P01_OD.xlsx",
    reads: 1,
    derived: 0,
    label: "Raw data",
    A1: 0.1462,
    B3: 0.1503,
    H12: 0.0461,
  },
  {
    // The file's first table is the one at 45 s
    file: "Tecan_Spark_SparkControl/Example_data.xlsx",
    reads: 74,
    derived: 0,
    label: "45s",
    A1: 0.037747,
    B3: 0.03753,
    H12: 0.29857,
  },
  {
    file: "Thermo_SkanIt/skanit_data.xlsx",
    reads: 10,
    derived: 9,
    label: "Absorbance 1_01 · Plate 1 · Abs",
    A1: 1.7455,
    B3: 0.3925,
    H12: 0.1032,
  },
];

describe.skipIf(!existsSync(samples))("parsePlateFile: real exports", () => {
  it.each(EXPECTED)("$file", ({ file, reads, derived, label, A1, B3, H12 }) => {
    const found = parsePlateFile(new Uint8Array(readFileSync(resolve(samples, file))));

    expect(found).toHaveLength(reads);
    expect(found.filter((read) => read.derived)).toHaveLength(derived);

    // Raw reads come before computed tables
    const firstDerived = found.findIndex((read) => read.derived);
    if (firstDerived !== -1)
      expect(found.slice(firstDerived).every((read) => read.derived)).toBe(true);

    const [first] = found;
    expect(first.label).toBe(label);
    expect(first.derived).toBe(false);
    expect(first.plate[0][0]).toBeCloseTo(A1, 10);
    expect(first.plate[1][2]).toBeCloseTo(B3, 10);
    if (H12 === null) expect(first.plate[7][11]).toBeNull();
    else expect(first.plate[7][11]).toBeCloseTo(H12, 10);

    // Every plate is 8 × 12
    for (const read of found) {
      expect(read.plate).toHaveLength(8);
      read.plate.forEach((row) => expect(row).toHaveLength(12));
    }
  });
});
