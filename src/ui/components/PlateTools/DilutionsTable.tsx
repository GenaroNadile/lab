import { useState, type Dispatch, type SetStateAction } from "react";
import { PlateTable, type WellInput } from "../PlateTable";
import {
  columnWells,
  createEmptyPlate,
  positiveNumber,
  rowWells,
  withWell,
  withWells,
  type LabelsPlate,
  type Plate,
  type Well,
} from "../PlateTable/plate";
import { styles } from "./PlateTools.styles";

export type DilutionsProps = {
  dilutions: Plate;
  setDilutions: Dispatch<SetStateAction<Plate>>;
  isBlank: (well: Well) => boolean;
  isStandard: (well: Well) => boolean;
  labels: LabelsPlate;
};

const SAMPLE: WellInput = { name: "Dilución", prefix: "1:", positive: true };
const STANDARD: WellInput = { name: "Sin dilución", text: "Estándar" };
const BLANK: WellInput = { name: "Concentración", prefix: "C", readOnly: true };

/** The plate with an input per well, for the samples' dilutions. Standards are
 *  locked, and blanks have a fixed concentration of 0. */
export const DilutionsTable = ({
  dilutions,
  setDilutions,
  isBlank,
  isStandard,
  labels,
}: DilutionsProps) => {
  const [factorInput, setFactorInput] = useState("");
  const factor = positiveNumber(factorInput);

  const shown = dilutions.map((row, r) =>
    row.map((value, c) => (isBlank({ row: r, col: c }) ? 0 : value)),
  );

  /** Only the samples among the wells: blanks and standards have no dilution */
  const fill = (wells: Well[]) => {
    if (factor === null) return;
    const samples = wells.filter((w) => !isBlank(w) && !isStandard(w));
    setDilutions((prev) => withWells(prev, samples, factor));
  };

  return (
    <>
      <div className={styles.hint}>
        Para una dilución 1:10 (1 parte en 10 totales), ingresá 10. Los
        blancos y los estándares no llevan dilución.
      </div>
      <div className={styles.fill}>
        <label className={styles.fillField}>
          Factor 1:
          <input
            type="number"
            step="any"
            min="0"
            className={styles.fillInput}
            value={factorInput}
            onKeyDown={(e) => {
              if (e.key === "-") e.preventDefault();
            }}
            onChange={(e) => setFactorInput(e.target.value)}
          />
        </label>
        <span>
          {factor === null
            ? "Ingresá un factor mayor que 0 para aplicarlo a filas o columnas"
            : "Hacé clic en una fila o columna para aplicarlo a sus muestras"}
        </span>
        <button
          type="button"
          className={styles.clearButton}
          disabled={dilutions.flat().every((dilution) => dilution === null)}
          onClick={() => setDilutions(createEmptyPlate())}
        >
          Borrar todas las diluciones
        </button>
      </div>
      <PlateTable
        plate={shown}
        isBlank={isBlank}
        isStandard={isStandard}
        labels={labels}
        wellInput={(well) =>
          isBlank(well) ? BLANK : isStandard(well) ? STANDARD : SAMPLE
        }
        onWellChange={(well, input) =>
          setDilutions((prev) => withWell(prev, well, input))
        }
        onColumnClick={(col) => fill(columnWells(col))}
        onRowClick={(row) => fill(rowWells(row))}
        headersDisabled={factor === null}
      />
    </>
  );
};
