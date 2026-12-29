import { useCallback, useMemo, useState } from "react";
import { useLocation } from "react-router";
import type { CalculationsState } from "../../../components/PlateAnalysis/types";
import { PlateMenu, type OpenMenu } from "../../../components/PlateMenu";
import { PlateTable } from "../../../components/PlateTable";
import {
  COLUMNS,
  createEmptyPlate,
  isSameWell,
  ROWS,
  withWell,
  type Plate,
  type Well,
} from "../../../components/PlateTable/plate";
import { styles } from "./Calculations.styles";
import {
  filledBlanks,
  hasValue,
  markBlank,
} from "../../../components/PlateAnalysis/blanks";
import { ValuesSummary } from "../../../components/PlateAnalysis/ValuesSummary";
import { emptyPlate } from "../../../components/PlateFiles/parsing/cells";
import { PlatePreview } from "../../../components/PlateFiles/PlatePreview";

type ViabilityValues = {
  blanks: {
    average: number | "N/A";
    min: number | "N/A";
    max: number | "N/A";
  } | null;
  controls: {
    average: number | "N/A";
    min: number | "N/A";
    max: number | "N/A";
  } | null;
};

// The firsts and lasts rows and columns are not used, we called them PBS
const isPbs = ({ row, col }: Well) =>
  row === 0 ||
  row === ROWS.length - 1 ||
  col === 0 ||
  col === COLUMNS.length - 1;

const removeWell = (list: Well[], wells: Well[]) =>
  list.filter((w) => !wells.some((other) => isSameWell(w, other)));

const addWell = (list: Well[], wells: Well[]) => [
  ...list,
  ...removeWell(wells, list),
];

// Average of the wells only if they are all filled
const averageOf = (values: (number | null)[]): number | "N/A" => {
  if (values.length === 0) return "N/A";
  if (!values.every((value: number | null) => value !== null)) return "N/A";
  return values.reduce((acc, value) => acc + value, 0) / values.length;
};

const MTTCalculations = () => {
  const fromFiles = useLocation().state as CalculationsState | null;

  // Fill the wells with the file data or empty values
  const [plate, setPlate] = useState<Plate>(
    () => fromFiles?.plate ?? createEmptyPlate(),
  );
  // Fill the same structure as plate with the concentrations
  const [concentrations, setConcentrations] = useState<Plate>(
    () => fromFiles?.concentrations ?? createEmptyPlate(),
  );

  const [blanks, setBlanks] = useState<Well[]>([]);
  const [controls, setControls] = useState<Well[]>([]);
  const [menu, setMenu] = useState<OpenMenu | null>(null);

  const isBlank = (well: Well) => blanks.some((b) => isSameWell(b, well));
  const isControl = (well: Well) => controls.some((c) => isSameWell(c, well));

  const addBlank = (well: Well) => {
    if (!hasValue(plate, well)) return;
    setControls((prev) => removeWell(prev, [well]));
    setBlanks((prev) => markBlank(prev, well, plate));
  };
  /** Unmarks the blanks left without a value */
  const dropEmptyBlanks = () => setBlanks((prev) => filledBlanks(prev, plate));
  const removeBlank = (well: Well) =>
    setBlanks((prev) => removeWell(prev, [well]));

  const addControls = (wells: Well[]) => {
    setBlanks((prev) => removeWell(prev, wells));
    setControls((prev) => addWell(prev, wells));
  };
  const removeControls = (wells: Well[]) =>
    setControls((prev) => removeWell(prev, wells));

  const closeMenu = useCallback(() => setMenu(null), []);
  console.log(blanks);
  console.log(controls);
  const viabilityValues = useMemo(() => {
    const values: ViabilityValues = {
      blanks: null,
      controls: null,
    };

    // A blank being retyped may be empty for a moment: it is left out
    const blankValues = filledBlanks(blanks, plate).map(
      ({ row, col }) => plate[row][col],
    );
    console.log(blankValues);
    if (
      blankValues.length > 0 &&
      blankValues.every((value) => value !== null)
    ) {
      values.blanks = {
        average: averageOf(blankValues),
        min: Math.min(...blankValues),
        max: Math.max(...blankValues),
      };
    }

    const controlValues = controls.map(({ row, col }) => plate[row][col]);
    if (
      controlValues.length > 0 &&
      controlValues.every((value) => value !== null)
    ) {
      values.controls = {
        average: averageOf(controlValues),
        min: Math.min(...controlValues),
        max: Math.max(...controlValues),
      };
    }

    return values;
  }, [blanks, controls, plate]);

  const viabilityPlate = useMemo<Plate>(() => {
    // Plain consts, so the narrowing to number holds inside the callbacks
    const blanksAverage = viabilityValues.blanks?.average;
    const controlsAverage = viabilityValues.controls?.average;
    if (
      typeof blanksAverage !== "number" ||
      typeof controlsAverage !== "number"
    ) {
      return emptyPlate();
    }

    const range = controlsAverage - blanksAverage;
    return plate.map((row) =>
      row.map((value) =>
        value !== null ? ((value - blanksAverage) / range) * 100 : null,
      ),
    );
  }, [viabilityValues, plate]);

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>MTT</h2>
      <p role="note" className={styles.pending}>
        Los cálculos de viabilidad e IC50 todavía no están disponibles.
      </p>
      <PlateTable
        plate={plate}
        isBlank={isBlank}
        isControl={isControl}
        isPbs={isPbs}
        onWellChange={(well, input) =>
          setPlate((prev) => withWell(prev, well, input))
        }
        onWellBlur={dropEmptyBlanks}
        onWellContextMenu={(well, x, y) =>
          ![0, 11].includes(well.col) &&
          ![0, 7].includes(well.row) &&
          setMenu({ x, y, well })
        }
      />
      <ValuesSummary values={viabilityValues.blanks} title="Blancos" />
      <ValuesSummary values={viabilityValues.controls} title="Control" />
      <h3 className={styles.subtitle}>Concentraciones</h3>
      <PlateTable
        plate={concentrations}
        isBlank={isBlank}
        isControl={isControl}
        isPbs={isPbs}
        onWellChange={(well, input) =>
          setConcentrations((prev) => withWell(prev, well, input))
        }
      />
      <h3 className={styles.subtitle}>Viabilidad</h3>
      <PlatePreview plate={viabilityPlate} isPbs={isPbs} />
      {menu && (
        <PlateMenu
          menu={menu}
          isBlank={isBlank}
          canBeBlank={(well) => hasValue(plate, well)}
          onAddBlank={addBlank}
          onRemoveBlank={removeBlank}
          controls={{
            isMarked: isControl,
            onAdd: addControls,
            onRemove: removeControls,
          }}
          onClose={closeMenu}
        />
      )}
    </div>
  );
};

export default MTTCalculations;
