/** Microplate readers (ELISA readers) the user can pick, grouped by
 *  manufacturer. Each manufacturer's software decides the export format, so
 *  it's kept here for when the parsing depends on the reader.
 *  Only manufacturers whose export has been tested against a real sample
 *  (see muestras_lectores/) are listed. */
export type ReaderGroup = {
  manufacturer: string;
  software: string;
  models: string[];
};

export const READERS: ReaderGroup[] = [
  {
    manufacturer: "Tabla excel o csv",
    software: "Tabla propia",
    models: ["Filas A-H y columnas 1-12"],
  },
  {
    manufacturer: "Agilent BioTek",
    software: "Gen5",
    models: [
      "Synergy H1",
      "Synergy HTX",
      "Synergy Neo2",
      "Epoch",
      "Cytation",
      "ELx800",
      "ELx808",
    ],
  },
  {
    manufacturer: "Molecular Devices",
    software: "SoftMax Pro",
    models: [
      "SpectraMax M2",
      "SpectraMax M3",
      "SpectraMax M4",
      "SpectraMax M5",
      "SpectraMax iD3",
      "SpectraMax iD5",
      "SpectraMax ABS",
      "SpectraMax Plus 384",
      "FlexStation",
      "FilterMax",
    ],
  },
  {
    manufacturer: "Tecan",
    software: "i-control / SparkControl / Magellan",
    models: [
      "Infinite M200",
      "Infinite M Plex",
      "Infinite F50",
      "Infinite Lumi",
      "Spark",
      "Sunrise",
    ],
  },
  {
    manufacturer: "Thermo Fisher",
    software: "SkanIt",
    models: [
      "Multiskan FC",
      "Multiskan GO",
      "Multiskan SkyHigh",
      "Varioskan LUX",
      "Fluoroskan",
    ],
  },
  {
    manufacturer: "BMG Labtech",
    software: "Control + MARS",
    models: ["CLARIOstar", "PHERAstar", "FLUOstar Omega", "SPECTROstar Nano"],
  },
  {
    manufacturer: "Revvity (ex PerkinElmer)",
    software: "EnVision Workstation / Kaleido",
    models: ["EnVision", "EnSpire", "VICTOR Nivo", "VICTOR X"],
  },
];

export const readerId = (group: ReaderGroup, model: string) =>
  `${group.manufacturer} — ${model}`;

export const CUSTOM_TABLE_ID = readerId(READERS[0], READERS[0].models[0]);
