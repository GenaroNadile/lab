import {
  useCallback,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useLocation } from "react-router";
import { BlanksSummary } from "./BlanksSummary";
import { COLUMNS, ROWS } from "./constants";
import { styles } from "./ELISA.styles";
import { PlateTable } from "./PlateTable";
import { StandardCurve } from "./StandardCurve";
import type {
  BlanksValues,
  CalculationsState,
  Plate,
  Standard,
  Well,
} from "./types";
import type { MenuItem } from "./WellMenu";
import { WellMenu } from "./WellMenu";

const createEmptyPlate = (): Plate => ROWS.map(() => COLUMNS.map(() => null));

const isSameWell = (a: Well, b: Well) => a.row === b.row && a.col === b.col;

/** A column's wells, from A to H */
const columnWells = (col: number): Well[] => ROWS.map((_, row) => ({ row, col }));

/** What a right-click menu is for: one well, or a whole column */
type MenuTarget = { well: Well } | { col: number };

const ELISA = () => {
  // Plates read from the files screen's "Calcular" link; null when this
  // screen was opened some other way
  const fromFiles = useLocation().state as CalculationsState | null;

  // The initializers only run on the first render: after that, the plates
  // are edited here and the navigation state is no longer used
  const [plate, setPlate] = useState<Plate>(
    () => fromFiles?.plate ?? createEmptyPlate(),
  );
  const [secondPlate, setSecondPlate] = useState<Plate>(
    () => fromFiles?.secondPlate ?? createEmptyPlate(),
  );

  const [blanks, setBlanks] = useState<Well[]>([]);
  const [standards, setStandards] = useState<Standard[]>([]);
  const [menu, setMenu] = useState<
    ({ x: number; y: number } & MenuTarget) | null
  >(null);

  const setWell =
    (setFunction: Dispatch<SetStateAction<Plate>>) =>
    ({ row: rowIndex, col: colIndex }: Well, input: string) => {
      const value = input === "" ? null : Number(input);
      setFunction((prev) =>
        prev.map((row, r) =>
          r !== rowIndex
            ? row
            : row.map((well, c) => (c !== colIndex ? well : value)),
        ),
      );
    };

  const isBlank = (well: Well) => blanks.some((b) => isSameWell(b, well));

  const blanksValues = useMemo<BlanksValues | null>(() => {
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
    setBlanks((prev) => prev.filter((b) => !wells.some((w) => isSameWell(b, w))));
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

  const menuItems = (well: Well): MenuItem[] => {
    if (isBlank(well)) {
      return [{ label: "Quitar blanco", onSelect: () => removeBlank(well) }];
    }
    if (isStandard(well)) {
      return [{ label: "Quitar estándar", onSelect: () => removeStandard(well) }];
    }
    return [
      { label: "Marcar como blanco", onSelect: () => addBlank(well) },
      { label: "Marcar como estándar", onSelect: () => addStandards([well]) },
    ];
  };

  const columnMenuItems = (col: number): MenuItem[] => {
    const wells = columnWells(col);
    const name = COLUMNS[col];
    const items: MenuItem[] = [];
    if (!wells.every(isStandard)) {
      items.push({
        label: `Marcar columna ${name} como estándares (A a H)`,
        onSelect: () => addStandards(wells),
      });
    }
    if (wells.some(isStandard)) {
      items.push({
        label: `Quitar columna ${name} de estándares`,
        onSelect: () => removeStandards(wells),
      });
    }
    return items;
  };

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
        onWellChange={setWell(setPlate)}
        onWellContextMenu={openMenu}
        onColumnContextMenu={openColumnMenu}
      />
      <BlanksSummary blanksValues={blanksValues} />
      <StandardCurve
        standards={standards}
        plate={plate}
        blanksAverage={blanksAverage}
        isSample={(well) => !isBlank(well) && !isStandard(well)}
        onConcentrationChange={setConcentration}
      />
      <PlateTable
        plate={secondPlate}
        isBlank={() => false}
        onWellChange={setWell(setSecondPlate)}
        average={blanksAverage}
      />
      {menu && (
        <WellMenu
          x={menu.x}
          y={menu.y}
          onClose={closeMenu}
          items={"well" in menu ? menuItems(menu.well) : columnMenuItems(menu.col)}
        />
      )}
    </div>
  );
};

export default ELISA;
