import { useCallback, useMemo, useState } from "react";
import { PlateTable } from "../PlateTable";
import { isSameWell, withWell } from "../PlateTable/plate";
import { ValuesSummary } from "./ValuesSummary";
import type { OpenMenu } from "../PlateMenu";
import { PlateMenu } from "../PlateMenu";
import { styles } from "./PlateAnalysis.styles";
import { StandardCurve } from "./StandardCurve";
import type {
  SummaryValues,
  CurveOptions,
  Plate,
  Standard,
  Well,
} from "./types";

type Props = {
  /** The plate to start from; it is edited here afterwards */
  initialPlate: Plate;
  /** What the calibration curve and the samples show */
  curveOptions?: CurveOptions;
};

/** One plate's whole analysis: its wells, marked as blanks, standards or
 *  samples, the calibration curve and the samples' concentrations */
export const PlateAnalysis = ({ initialPlate, curveOptions }: Props) => {
  const [plate, setPlate] = useState<Plate>(initialPlate);
  const [blanks, setBlanks] = useState<Well[]>([]);
  const [standards, setStandards] = useState<Standard[]>([]);
  const [menu, setMenu] = useState<OpenMenu | null>(null);

  const isBlank = (well: Well) => blanks.some((b) => isSameWell(b, well));

  const blanksValues = useMemo<SummaryValues | null>(() => {
    const values = blanks.map(({ row, col }) => plate[row][col]);

    if (!values.every((value) => value !== null)) {
      return null;
    }

    if (values.length === 0) {
      return { average: "N/A", max: "N/A", min: "N/A" };
    }

    return {
      average: values.reduce((acc, value) => acc + value, 0) / values.length,
      max: Math.max(...values),
      min: Math.min(...values),
    };
  }, [blanks, plate]);

  const isStandard = (well: Well) =>
    standards.some((s) => isSameWell(s.well, well));

  const removeBlank = (well: Well) =>
    setBlanks((prev) => prev.filter((b) => !isSameWell(b, well)));

  const removeStandard = (well: Well) =>
    setStandards((prev) => prev.filter((s) => !isSameWell(s.well, well)));

  // A well is either a blank or a standard: marking it as one unmarks the other
  const addBlank = (well: Well) => {
    removeStandard(well);
    setBlanks((prev) =>
      prev.some((b) => isSameWell(b, well)) ? prev : [...prev, well],
    );
  };

  /** Marks wells as standards, in the order given. Wells already marked keep
   *  their concentration; blanks among them stop being blanks. */
  const addStandards = (wells: Well[]) => {
    setBlanks((prev) =>
      prev.filter((b) => !wells.some((w) => isSameWell(b, w))),
    );
    setStandards((prev) => [
      ...prev,
      ...wells
        .filter((w) => !prev.some((s) => isSameWell(s.well, w)))
        .map((well) => ({ well, concentration: null })),
    ]);
  };

  const removeStandards = (wells: Well[]) =>
    setStandards((prev) =>
      prev.filter((s) => !wells.some((w) => isSameWell(s.well, w))),
    );

  const setConcentration = (well: Well, input: string) =>
    setStandards((prev) =>
      prev.map((s) =>
        isSameWell(s.well, well)
          ? { ...s, concentration: input === "" ? null : Number(input) }
          : s,
      ),
    );

  const openMenu = (well: Well, x: number, y: number) =>
    setMenu({ x, y, well });

  const openColumnMenu = (col: number, x: number, y: number) =>
    setMenu({ x, y, col });

  const closeMenu = useCallback(() => setMenu(null), []);

  /** The blanks average, or 0 while there is none to subtract */
  const blanksAverage =
    typeof blanksValues?.average !== "string" ? blanksValues?.average || 0 : 0;

  return (
    <div className={styles.container}>
      <PlateTable
        plate={plate}
        isBlank={isBlank}
        isStandard={isStandard}
        onWellChange={(well, input) =>
          setPlate((prev) => withWell(prev, well, input))
        }
        onWellContextMenu={openMenu}
        onColumnContextMenu={openColumnMenu}
      />
      <ValuesSummary values={blanksValues} />
      <StandardCurve
        standards={standards}
        plate={plate}
        blanksAverage={blanksAverage}
        isSample={(well) => !isBlank(well) && !isStandard(well)}
        onConcentrationChange={setConcentration}
        {...curveOptions}
      />
      {menu && (
        <PlateMenu
          menu={menu}
          isBlank={isBlank}
          onAddBlank={addBlank}
          onRemoveBlank={removeBlank}
          standards={{
            isMarked: isStandard,
            onAdd: addStandards,
            onRemove: removeStandards,
          }}
          onClose={closeMenu}
        />
      )}
    </div>
  );
};
