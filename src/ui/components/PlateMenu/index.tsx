import {
  COLUMNS,
  columnWells,
  ROWS,
  rowWells,
  type Well,
} from "../PlateTable/plate";
import type { MenuItem } from "./WellMenu";
import { WellMenu } from "./WellMenu";

/** What a right-click menu is for: one well, or a whole column or row */
export type MenuTarget = { well: Well } | { col: number } | { row: number };

/** An open menu: where it opens and what it is for */
export type OpenMenu = { x: number; y: number } & MenuTarget;

/** A kind of mark the menu can add and remove */
type Marks = {
  isMarked: (well: Well) => boolean;
  onAdd: (wells: Well[]) => void;
  onRemove: (wells: Well[]) => void;
};

type Props = {
  menu: OpenMenu;
  isBlank: (well: Well) => boolean;
  /** Whether a well can be marked as a blank: an empty one can't */
  canBeBlank: (well: Well) => boolean;
  onAddBlank: (well: Well) => void;
  onRemoveBlank: (well: Well) => void;
  /** Standards: their options, for wells, columns and rows, only show when given */
  standards?: Marks;
  /** Controls: their options only show when given */
  controls?: Marks;
  /** Marks a well as treated; the option only shows when this is given */
  onAddTreated?: (well: Well) => void;
  onClose: () => void;
};

/** The plate's right-click menu: marks wells as blanks, standards or
 *  controls (whole columns or rows as standards), and unmarks them */
export const PlateMenu = ({
  menu,
  isBlank,
  canBeBlank,
  onAddBlank,
  onRemoveBlank,
  standards,
  controls,
  onAddTreated,
  onClose,
}: Props) => {
  const wellItems = (well: Well): MenuItem[] => {
    if (isBlank(well)) {
      return [{ label: "Quitar blanco", onSelect: () => onRemoveBlank(well) }];
    }
    if (standards?.isMarked(well)) {
      return [
        { label: "Quitar estándar", onSelect: () => standards.onRemove([well]) },
      ];
    }
    if (controls?.isMarked(well)) {
      return [
        { label: "Quitar control", onSelect: () => controls.onRemove([well]) },
      ];
    }
    const items: MenuItem[] = [
      canBeBlank(well)
        ? { label: "Marcar como blanco", onSelect: () => onAddBlank(well) }
        : {
            label: "Marcar como blanco (pocillo vacío)",
            onSelect: () => {},
            disabled: true,
          },
    ];
    if (standards) {
      items.push({
        label: "Marcar como estándar",
        onSelect: () => standards.onAdd([well]),
      });
    }
    if (controls) {
      items.push({
        label: "Marcar como control",
        onSelect: () => controls.onAdd([well]),
      });
    }
    if (onAddTreated) {
      items.push({
        label: "Marcar como tratado",
        onSelect: () => onAddTreated(well),
      });
    }
    return items;
  };

  /** Options for a whole column or row. name: "columna 1"; range: "A a H" */
  const lineItems = (wells: Well[], name: string, range: string): MenuItem[] => {
    if (!standards) return [];
    const items: MenuItem[] = [];
    if (!wells.every(standards.isMarked)) {
      items.push({
        label: `Marcar ${name} como estándares (${range})`,
        onSelect: () => standards.onAdd(wells),
      });
    }
    if (wells.some(standards.isMarked)) {
      items.push({
        label: `Quitar ${name} de estándares`,
        onSelect: () => standards.onRemove(wells),
      });
    }
    return items;
  };

  const menuItems = (): MenuItem[] => {
    if ("well" in menu) return wellItems(menu.well);
    if ("col" in menu) {
      const { col } = menu;
      return lineItems(columnWells(col), `columna ${COLUMNS[col]}`, "A a H");
    }
    const { row } = menu;
    return lineItems(rowWells(row), `fila ${ROWS[row]}`, "1 a 12");
  };

  return (
    <WellMenu
      x={menu.x}
      y={menu.y}
      onClose={onClose}
      items={menuItems()}
    />
  );
};
