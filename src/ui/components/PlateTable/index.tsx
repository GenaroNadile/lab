import {
  useRef,
  useState,
  type Dispatch,
  type KeyboardEvent,
  type SetStateAction,
} from "react";
import {
  COLUMNS,
  ROWS,
  type LabelsPlate,
  type Plate,
  type Well,
} from "./plate";
import { emptyLabelsPlate } from "../PlateFiles/parsing/cells";
import { styles } from "./PlateTable.styles";
import { Modal } from "../Modal";
import { PlateDots } from "./PlateDots";
import { Icon } from "../Icon";
import tagIcon from "../../assets/tag.svg";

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
  /** A well was right-clicked at (x, y), in viewport coordinates */
  onWellContextMenu?: (well: Well, x: number, y: number) => void;
  /** A column header was right-clicked at (x, y): col is an index into COLUMNS */
  onColumnContextMenu?: (col: number, x: number, y: number) => void;
  /** A row header was right-clicked at (x, y): row is an index into ROWS */
  onRowContextMenu?: (row: number, x: number, y: number) => void;
  average?: number;
  /** A label per well, null while a well has none. Empty when left out */
  labels?: LabelsPlate;
  /** Sets the labels: a new plate of labels, or a function of the current one */
  setLabels?: Dispatch<SetStateAction<LabelsPlate>>;
};

/** The 96-well plate: one number input per well */
export const PlateTable = ({
  plate,
  isBlank,
  isStandard,
  isControl,
  isPbs,
  onWellChange,
  onWellContextMenu,
  onColumnContextMenu,
  onRowContextMenu,
  average,
  labels = emptyLabelsPlate(),
  setLabels,
}: Props) => {
  /** The input elements, same shape as the plate: inputs.current[row][col] */
  const inputs = useRef<(HTMLInputElement | null)[][]>([]);

  /** The well being typed in: it shows the raw value, the rest show value - average */
  const [editing, setEditing] = useState<Well | null>(null);

  /** Whether the dots view of the plate is open */
  const [showDots, setShowDots] = useState(false);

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
      <Modal
        open={showDots}
        onClose={() => setShowDots(false)}
        title="Etiquetas"
      >
        <PlateDots labels={labels} setLabels={setLabels} />
      </Modal>
      <table className={styles.plate}>
        <thead>
          <tr>
            {/* The corner has no header of its own: it holds the button that
                opens the dots view, to label the wells */}
            <th aria-label="Fila" className={styles.corner}>
              <button
                type="button"
                aria-label="Etiquetar tabla"
                title="Etiquetar tabla"
                className={styles.dotsButton}
                onClick={() => setShowDots(true)}
              >
                <Icon src={tagIcon} className={styles.dotsButtonIcon} />
              </button>
            </th>
            {COLUMNS.map((col, c) => (
              <th
                key={col}
                scope="col"
                className={
                  onColumnContextMenu ? styles.menuHeader : styles.header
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
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row, r) => (
            <tr key={row}>
              <th
                scope="row"
                className={onRowContextMenu ? styles.menuHeader : styles.header}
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
                {row}
              </th>
              {COLUMNS.map((col, c) => {
                const well = { row: r, col: c };
                const isEditing = editing?.row === r && editing?.col === c;
                return (
                  <td
                    key={col}
                    // The full label after a moment's hover, since a long one
                    // is cut short. On the cell, not the label: the label lets
                    // the mouse through to the input, so it gets no hover
                    title={labels[r][c] ?? undefined}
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
                    {labels[r][c] !== null && (
                      // aria-hidden: the input's label already says it
                      <span aria-hidden="true" className={styles.wellLabel}>
                        {labels[r][c]}
                      </span>
                    )}
                    <input
                      ref={(el) => {
                        (inputs.current[r] ??= [])[c] = el;
                      }}
                      onKeyDown={(e) => onKeyDown(e, well)}
                      type="number"
                      step="any"
                      aria-label={[
                        average !== undefined
                          ? `Pocillo ${row}${col} - ${average}`
                          : `Pocillo ${row}${col}`,
                        labels[r][c],
                      ]
                        .filter(Boolean)
                        .join(", ")}
                      className={
                        labels[r][c] !== null
                          ? styles.labeledWellInput
                          : styles.wellInput
                      }
                      value={displayValue(plate[r][c], isEditing)}
                      onFocus={() => setEditing(well)}
                      onBlur={() => setEditing(null)}
                      onChange={(e) => onWellChange(well, e.target.value)}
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
