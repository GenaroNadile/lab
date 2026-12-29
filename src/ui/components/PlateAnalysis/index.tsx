import { useCallback, useMemo, useState } from "react";
import { PlateTable } from "../PlateTable";
import {
  createEmptyPlate,
  dilutionText,
  isSameWell,
  withWell,
  type LabelsPlate,
  type TagsPlate,
} from "../PlateTable/plate";
import { PlateTools } from "../PlateTools";
import type { OpenMenu } from "../PlateMenu";
import { PlateMenu } from "../PlateMenu";
import { filledBlanks, hasValue, markBlank } from "./blanks";
import { styles } from "./PlateAnalysis.styles";
import { StandardCurve } from "./StandardCurve";
import type { CurveOptions, Plate, Standard, Well } from "./types";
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
  /** Each sample's own dilution. A well marked as a blank or a standard keeps
   *  it, unused, in case it is unmarked */
  const [dilutions, setDilutions] = useState<Plate>(createEmptyPlate);
  const [blanks, setBlanks] = useState<Well[]>([]);
  const [standards, setStandards] = useState<Standard[]>([]);
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const [toolsMenu, setToolsMenu] = useState<{ x: number; y: number } | null>(
    null,
  );

  const isBlank = (well: Well) => blanks.some((b) => isSameWell(b, well));

  // While a blank is being retyped it may be empty for a moment: it is left out
  const blanksAverage = useMemo<number | "N/A">(() => {
    const values = blanks.flatMap(({ row, col }) => plate[row][col] ?? []);

    if (values.length === 0) {
      return "N/A";
    }

    return values.reduce((acc, value) => acc + value, 0) / values.length;
  }, [blanks, plate]);

  const isStandard = (well: Well) =>
    standards.some((s) => isSameWell(s.well, well));

  const removeBlank = (well: Well) =>
    setBlanks((prev) => prev.filter((b) => !isSameWell(b, well)));

  const removeStandard = (well: Well) =>
    setStandards((prev) => prev.filter((s) => !isSameWell(s.well, well)));

  // A well is either a blank or a standard: marking it as one unmarks the other
  const addBlank = (well: Well) => {
    if (!hasValue(plate, well)) return;
    removeStandard(well);
    setBlanks((prev) => markBlank(prev, well, plate));
  };

  /** Unmarks the blanks left without a value */
  const dropEmptyBlanks = () => setBlanks((prev) => filledBlanks(prev, plate));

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
  const closeToolsMenu = useCallback(() => setToolsMenu(null), []);

  /** What each well has: a sample's dilution, or the concentration of a
   *  standard or a blank */
  const tags: TagsPlate = dilutions.map((row, r) =>
    row.map((dilution, c) => {
      const well = { row: r, col: c };
      if (isBlank(well)) return "C 0";
      const standard = standards.find((s) => isSameWell(s.well, well));
      if (standard) {
        return standard.concentration === null
          ? null
          : `C ${standard.concentration}`;
      }
      return dilution === null ? null : dilutionText(dilution);
    }),
  );

  const blanksValue = blanksAverage === "N/A" ? 0 : blanksAverage;

  const plateMinusBlanks = useMemo(() => {
    return plate.map((row) =>
      row.map((value) => (value ? value - blanksValue : value)),
    );
  }, [plate, blanksValue]);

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
          onWellBlur={dropEmptyBlanks}
          onWellContextMenu={openMenu}
          onColumnContextMenu={openColumnMenu}
          onRowContextMenu={openRowMenu}
          labels={labelsPlate}
          tags={tags}
          onCornerMenu={(x, y) => setToolsMenu({ x, y })}
        />
      </section>
      <section className={styles.blanks}>
        <h2 className={styles.blanksAverage}>
          Promedio Blancos: {blanksAverage}
        </h2>
      </section>
      <section className={styles.platePreview}>
        <h2>Valores - Blancos</h2>
        {showValuesMinusBlanks && (
          <PlatePreview plate={plateMinusBlanks} labels={labelsPlate} tags={tags} />
        )}
      </section>
      <StandardCurve
        standards={standards}
        plate={plate}
        blanksAverage={blanksValue}
        isSample={(well) => !isBlank(well) && !isStandard(well)}
        onConcentrationChange={setConcentration}
        labels={labelsPlate}
        dilutions={dilutions}
        tags={tags}
        {...curveOptions}
      />
      <PlateTools
        menu={toolsMenu}
        onCloseMenu={closeToolsMenu}
        labels={labelsPlate}
        setLabels={setLabelsPlate}
        dilutions={dilutions}
        setDilutions={setDilutions}
        isBlank={isBlank}
        isStandard={isStandard}
      />
      {menu && (
        <PlateMenu
          menu={menu}
          isBlank={isBlank}
          canBeBlank={(well) => hasValue(plate, well)}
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
