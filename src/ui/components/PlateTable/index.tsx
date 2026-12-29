import { useRef, useState, type KeyboardEvent } from "react";
import { twMerge } from "tailwind-merge";
import {
  COLUMNS,
  positiveNumber,
  ROWS,
  type LabelsPlate,
  type Plate,
  type TagsPlate,
  type Well,
} from "./plate";
import { emptyLabelsPlate } from "../PlateFiles/parsing/cells";
import { styles } from "./PlateTable.styles";
import { WellTag } from "./WellTag";
import { Icon } from "../Icon";
import menuIcon from "../../assets/menu.svg";

/** What a well's input holds, when it is not a plain reading */
export type WellInput = {
  /** What it is, for screen readers: "Dilución" */
  name: string;
  /** Shown before the value: "1:" */
  prefix?: string;
  /** Shown instead of the value, in a well that can't be edited */
  text?: string;
  /** Only accepts numbers above 0: anything else is never sent */
  positive?: boolean;
  readOnly?: boolean;
};

type Props = {
  plate: Plate;
  isBlank: (well: Well) => boolean;
  /** Wells marked as standards get a tint; none when left out */
  isStandard?: (well: Well) => boolean;
  /** Wells marked as controls get a green tint; none when left out */
  isControl?: (well: Well) => boolean;
  /** Wells filled with PBS get a yellow tint; none when left out */
  isPbs?: (well: Well) => boolean;
  /** A well's input changed: raw text, "" when cleared */
  onWellChange: (well: Well, input: string) => void;
  /** A well's input lost the focus: what was typed in it is final */
  onWellBlur?: () => void;
  /** A well was right-clicked at (x, y), in viewport coordinates */
  onWellContextMenu?: (well: Well, x: number, y: number) => void;
  /** A column header was right-clicked at (x, y): col is an index into COLUMNS */
  onColumnContextMenu?: (col: number, x: number, y: number) => void;
  /** A row header was right-clicked at (x, y): row is an index into ROWS */
  onRowContextMenu?: (row: number, x: number, y: number) => void;
  average?: number;
  /** A label per well, null while a well has none. Empty when left out */
  labels?: LabelsPlate;
  /** A dilution or concentration per well, shown next to its label */
  tags?: TagsPlate;
  /** What each well's input holds; plain readings when left out */
  wellInput?: (well: Well) => WellInput;
  /** The corner button was clicked: (x, y) is where its menu goes. There is
   *  no button when left out */
  onCornerMenu?: (x: number, y: number) => void;
  /** Makes the column headers buttons: col is an index into COLUMNS */
  onColumnClick?: (col: number) => void;
  /** Makes the row headers buttons: row is an index into ROWS */
  onRowClick?: (row: number) => void;
  /** Disables the headers' buttons */
  headersDisabled?: boolean;
};

/** The 96-well plate: one number input per well */
export const PlateTable = ({
  plate,
  isBlank,
  isStandard,
  isControl,
  isPbs,
  onWellChange,
  onWellBlur,
  onWellContextMenu,
  onColumnContextMenu,
  onRowContextMenu,
  average,
  labels = emptyLabelsPlate(),
  tags,
  wellInput,
  onCornerMenu,
  onColumnClick,
  onRowClick,
  headersDisabled = false,
}: Props) => {
  /** The input elements, same shape as the plate: inputs.current[row][col] */
  const inputs = useRef<(HTMLInputElement | null)[][]>([]);

  /** The well being typed in: it shows the raw value, the rest show value - average */
  const [editing, setEditing] = useState<Well | null>(null);

  /** Text in the well being typed in that can't be saved, like the "0" on the
   *  way to "0.5". Dropped when leaving the well; null when there is none */
  const [draft, setDraft] = useState<string | null>(null);

  /** What a well's input shows */
  const displayValue = (value: number | null, isEditing: boolean) => {
    if (value === null) return "";
    if (isEditing || average === undefined) return value;
    // toFixed + parseFloat removes float noise like 0.30000000000000004
    return parseFloat((value - average).toFixed(6));
  };

  const focusWell = (row: number, col: number) => {
    const input = inputs.current[row]?.[col];
    input?.focus();
    // Select after React re-renders the input with its raw value: replacing
    // the value would drop a selection made right away
    requestAnimationFrame(() => input?.select()); // so typing replaces the existing value
  };

  /** Enter: the well below (after H, the top of the next column).
   *  Shift+Enter: the well above (before A, the bottom of the previous column). */
  const onKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    { row, col }: Well,
  ) => {
    if (e.key === "-" && wellInput?.({ row, col }).positive) e.preventDefault();
    if (e.key !== "Enter") return;
    e.preventDefault();

    if (!e.shiftKey) {
      if (row < ROWS.length - 1) focusWell(row + 1, col);
      else if (col < COLUMNS.length - 1) focusWell(0, col + 1);
    } else {
      if (row > 0) focusWell(row - 1, col);
      else if (col > 0) focusWell(ROWS.length - 1, col - 1);
    }
  };

  return (
    <>
      <table className={styles.plate}>
        <thead>
          <tr>
            {/* The corner has no header of its own: it holds the button that
                opens the plate's menu */}
            <th aria-label="Fila" className={styles.corner}>
              {onCornerMenu && (
                <button
                  type="button"
                  aria-label="Opciones de la placa"
                  aria-haspopup="menu"
                  title="Opciones de la placa"
                  className={styles.cornerButton}
                  onClick={(e) => {
                    // Below the button, also when opened with the keyboard
                    const { left, bottom } =
                      e.currentTarget.getBoundingClientRect();
                    onCornerMenu(left, bottom + 4);
                  }}
                >
                  <Icon src={menuIcon} className={styles.cornerButtonIcon} />
                </button>
              )}
            </th>
            {COLUMNS.map((col, c) => (
              <th
                key={col}
                scope="col"
                className={
                  onColumnClick
                    ? styles.buttonHeader
                    : onColumnContextMenu
                      ? styles.menuHeader
                      : styles.header
                }
                title={
                  onColumnContextMenu
                    ? "Clic derecho: marcar la columna como estándares"
                    : undefined
                }
                onContextMenu={
                  onColumnContextMenu
                    ? (e) => {
                        e.preventDefault();
                        onColumnContextMenu(c, e.clientX, e.clientY);
                      }
                    : undefined
                }
              >
                {onColumnClick ? (
                  <button
                    type="button"
                    aria-label={`Aplicar a la columna ${col}`}
                    className={styles.headerButton}
                    disabled={headersDisabled}
                    onClick={() => onColumnClick(c)}
                  >
                    {col}
                  </button>
                ) : (
                  col
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row, r) => (
            <tr key={row}>
              <th
                scope="row"
                className={
                  onRowClick
                    ? styles.buttonHeader
                    : onRowContextMenu
                      ? styles.menuHeader
                      : styles.header
                }
                title={
                  onRowContextMenu
                    ? "Clic derecho: marcar la fila como estándares"
                    : undefined
                }
                onContextMenu={
                  onRowContextMenu
                    ? (e) => {
                        e.preventDefault();
                        onRowContextMenu(r, e.clientX, e.clientY);
                      }
                    : undefined
                }
              >
                {onRowClick ? (
                  <button
                    type="button"
                    aria-label={`Aplicar a la fila ${row}`}
                    className={styles.headerButton}
                    disabled={headersDisabled}
                    onClick={() => onRowClick(r)}
                  >
                    {row}
                  </button>
                ) : (
                  row
                )}
              </th>
              {COLUMNS.map((col, c) => {
                const well = { row: r, col: c };
                const isEditing = editing?.row === r && editing?.col === c;
                const label = labels[r][c];
                const tag = tags?.[r][c] ?? null;
                const holds = wellInput?.(well);
                const wellDraft = isEditing ? draft : null;
                return (
                  <td
                    key={col}
                    // The full label after a moment's hover, since a long one
                    // is cut short. On the cell, not the label: the label lets
                    // the mouse through to the input, so it gets no hover
                    title={[label, tag].filter(Boolean).join(" · ") || undefined}
                    className={
                      isBlank(well)
                        ? styles.blankWell
                        : isStandard?.(well)
                          ? styles.standardWell
                          : isControl?.(well)
                            ? styles.controlWell
                            : isPbs?.(well)
                              ? styles.pbsWell
                              : styles.well
                    }
                    onContextMenu={
                      onWellContextMenu
                        ? (e) => {
                            e.preventDefault();
                            onWellContextMenu(well, e.clientX, e.clientY);
                          }
                        : undefined
                    }
                  >
                    <WellTag label={label} tag={tag} />
                    {holds?.prefix && (
                      <span aria-hidden="true" className={styles.wellPrefix}>
                        {holds.prefix}
                      </span>
                    )}
                    <input
                      ref={(el) => {
                        (inputs.current[r] ??= [])[c] = el;
                      }}
                      onKeyDown={(e) => onKeyDown(e, well)}
                      type={holds?.text === undefined ? "number" : "text"}
                      step="any"
                      aria-label={[
                        holds && `${holds.name}:`,
                        average !== undefined
                          ? `Pocillo ${row}${col} - ${average}`
                          : `Pocillo ${row}${col}`,
                        label,
                        tag,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                      aria-invalid={wellDraft !== null || undefined}
                      readOnly={holds?.readOnly || holds?.text !== undefined}
                      className={twMerge(
                        label !== null || tag !== null
                          ? styles.labeledWellInput
                          : styles.wellInput,
                        wellDraft !== null && styles.invalidWellInput,
                      )}
                      value={
                        holds?.text ??
                        wellDraft ??
                        displayValue(plate[r][c], isEditing)
                      }
                      onFocus={() => {
                        setEditing(well);
                        setDraft(null);
                      }}
                      onBlur={(e) => {
                        // Text that isn't a number, like "1e", reads as "":
                        // React sees nothing to change, so it is cleared here
                        if (e.target.validity.badInput) e.target.value = "";
                        setEditing(null);
                        setDraft(null);
                        onWellBlur?.();
                      }}
                      onChange={(e) => {
                        const { value, validity } = e.target;
                        const isValid =
                          !holds?.positive ||
                          positiveNumber(value) !== null ||
                          (value === "" && !validity.badInput);
                        setDraft(isValid ? null : value);
                        if (isValid) onWellChange(well, value);
                      }}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
};
