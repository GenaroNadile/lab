import { emptyPlate, countValues, toNumber, wellPosition } from "./cells";
import { numberRepeatedLabels, type PlateRead } from "./findPlates";

const attribute = (tag: string, name: string) =>
  decodeEntities(new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1] ?? "");

const decodeEntities = (value: string) =>
  value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

/** True for SoftMax Pro's XML export: <Experiment><PlateSections>… */
export const isSoftMaxXml = (content: string) => /<PlateSection\b/.test(content);

/** Reads SoftMax Pro's XML export: one PlateSection per plate, with its wells
 *  per wavelength. A kinetic read has several values per well (one per time
 *  point), separated by spaces: each time point becomes a plate.
 *  Plain text parsing, so it works the same in the app and in Node. */
export const readSoftMaxXml = (xml: string): PlateRead[] => {
  const reads: PlateRead[] = [];

  for (const section of xml.split(/<PlateSection\b/).slice(1)) {
    const tag = section.slice(0, section.indexOf(">"));
    const name = attribute(tag, "Name");
    const plateType = attribute(section, "PlateType");
    if (/\b(384|1536)\b/.test(plateType)) continue;

    // Wavelength index → nm, from <WavelengthSettings>
    const nm = new Map<string, string>();
    const settings = /<WavelengthSettings[\s\S]*?<\/WavelengthSettings>/.exec(section)?.[0] ?? "";
    for (const [, index, value] of settings.matchAll(/<Wavelength Index="(\d+)">([^<]*)</g))
      nm.set(index, value.trim());

    const blocks = section.split(/<Wavelength WavelengthIndex="/).slice(1);
    for (const block of blocks) {
      const index = block.slice(0, block.indexOf('"'));
      const values = new Map<string, (number | null)[]>();
      for (const [, wellTag, body] of block.matchAll(/<Well\b([^>]*)>([\s\S]*?)<\/Well>/g)) {
        const raw = /<RawData>([^<]*)<\/RawData>/.exec(body)?.[1] ?? "";
        values.set(attribute(wellTag, "Name"), raw.trim().split(/\s+/).map(toNumber));
      }
      if ([...values.keys()].some((well) => !wellPosition(well))) continue; // not 96 wells

      const points = Math.max(0, ...[...values.values()].map((v) => v.length));
      for (let t = 0; t < points; t++) {
        const plate = emptyPlate();
        values.forEach((series, well) => {
          const position = wellPosition(well)!;
          plate[position.row][position.col] = series[t] ?? null;
        });
        if (countValues(plate) === 0) continue;

        const wavelength = nm.get(index);
        const label = [
          name,
          wavelength ? `${wavelength} nm` : "",
          points > 1 ? `lectura ${t + 1}` : "",
        ]
          .filter(Boolean)
          .join(" · ");
        reads.push({ label, plate, derived: false });
      }
    }
  }

  return numberRepeatedLabels(reads);
};
