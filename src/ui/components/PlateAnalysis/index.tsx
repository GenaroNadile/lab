import { useCallback, useMemo, useState } from "react";
import { PlateTable } from "../PlateTable";
import { isSameWell, withWell, type LabelsPlate } from "../PlateTable/plate";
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
import { PlatePreview } from "../PlateFiles/PlatePreview";
import { emptyLabelsPlate } from "../PlateFiles/parsing/cells";

type Props = {
  /** The experiment's name, shown above the plate in the PDF */
  title?: string;
  initialPlate: Plate;
  curveOptions?: CurveOptions;
  showValuesMinusBlanks?: boolean;
};

export const PlateAnalysis = ({
  title,
  initialPlate,
  curveOptions,
  showValuesMinusBlanks,
}: Props) => {
  const [plate, setPlate] = useState<Plate>(initialPlate);
  const [labelsPlate, setLabelsPlate] =
    useState<LabelsPlate>(emptyLabelsPlate());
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

  const openRowMenu = (row: number, x: number, y: number) =>
    setMenu({ x, y, row });

  const closeMenu = useCallback(() => setMenu(null), []);

  /** The blanks average, or 0 while there is none to subtract */
  const blanksAverage =
    typeof blanksValues?.average !== "string" ? blanksValues?.average || 0 : 0;

  const plateMinusBlanks = useMemo(() => {
    return plate.map((row) =>
      row.map((value) => (value ? value - blanksAverage : value)),
    );
  }, [plate, blanksAverage]);

  return (
    <div className={styles.container}>
      <section className={styles.plateValues}>
        {title && <h1 className={styles.experimentTitle}>{title}</h1>}
        <h2>Valores</h2>
        <PlateTable
          plate={plate}
          isBlank={isBlank}
          isStandard={isStandard}
          onWellChange={(well, input) =>
            setPlate((prev) => withWell(prev, well, input))
          }
          onWellContextMenu={openMenu}
          onColumnContextMenu={openColumnMenu}
          onRowContextMenu={openRowMenu}
          labels={labelsPlate}
          setLabels={setLabelsPlate}
        />
      </section>
      <ValuesSummary values={blanksValues} />
      <section className={styles.platePreview}>
        <h2>Valores - Blancos</h2>
        {showValuesMinusBlanks && (
          <PlatePreview plate={plateMinusBlanks} labels={labelsPlate} />
        )}
      </section>
      <StandardCurve
        standards={standards}
        plate={plate}
        blanksAverage={blanksAverage}
        isSample={(well) => !isBlank(well) && !isStandard(well)}
        onConcentrationChange={setConcentration}
        labels={labelsPlate}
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
