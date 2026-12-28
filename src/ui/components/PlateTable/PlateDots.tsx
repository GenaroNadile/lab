import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { COLUMNS, ROWS, type LabelsPlate } from "./plate";
import { styles } from "./PlateTable.styles";
import checkIcon from "../../assets/check.svg";
import tagIcon from "../../assets/tag.svg";
import trashIcon from "../../assets/trash.svg";
import { Icon } from "../Icon";

type Props = {
  labels: LabelsPlate;
  setLabels?: Dispatch<SetStateAction<LabelsPlate>>;
};

export const PlateDots = ({ labels, setLabels }: Props) => {
  const [addedLabels, setAddedLabels] = useState<Set<string>>(new Set());

  const labelOptions = useMemo(
    () =>
      new Set([
        ...labels
          .flat()
          .filter((label) => label !== null)
          .filter((label) => !addedLabels.has(label)),
        ...addedLabels,
      ]),
    [labels, addedLabels],
  );

  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);

  const selectedButtons = useMemo<[number, number][]>(() => {
    if (selectedLabel === null) return [];
    return labels.flatMap((rowLabels, r) =>
      rowLabels.flatMap((label, c): [number, number][] =>
        label === selectedLabel ? [[r, c]] : [],
      ),
    );
  }, [labels, selectedLabel]);

  const isSelected = (r: number, c: number) =>
    selectedButtons.some(([row, col]) => row === r && col === c);

  const canLabel = selectedLabel !== null && !!setLabels;

  const labelWell = (r: number, c: number) => {
    if (selectedLabel === null || !setLabels) return;
    setLabels((prev) =>
      prev.map((rowLabels, row) =>
        row !== r
          ? rowLabels
          : rowLabels.map((label, col) => {
              if (col === c && selectedLabel !== label) {
                return selectedLabel;
              } else if (col === c && selectedLabel === label) {
                return null;
              } else {
                return label;
              }
            }),
      ),
    );
  };

  const [newLabel, setNewLabel] = useState("");

  const trimmedLabel = newLabel.trim();

  const labelsList = useRef<HTMLUListElement>(null);
  const scrollToNewLabel = useRef(false);

  const selectWellLabel = (r: number, c: number) => {
    const label = labels[r][c];
    if (label === null) return;
    setSelectedLabel(label);
    const index = [...labelOptions].indexOf(label);
    labelsList.current?.children[index]?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  };

  const deleteLabel = (label: string) => {
    setLabels?.((prev) =>
      prev.map((rowLabels) =>
        rowLabels.map((wellLabel) => (wellLabel === label ? null : wellLabel)),
      ),
    );
    setAddedLabels((prev) => {
      const next = new Set(prev);
      next.delete(label);
      return next;
    });
    if (selectedLabel === label) setSelectedLabel(null);
  };

  const addLabel = () => {
    if (trimmedLabel === "") return;
    setAddedLabels((prev) => new Set(prev).add(trimmedLabel));
    setNewLabel("");
    setSelectedLabel(trimmedLabel);
    scrollToNewLabel.current = true;
  };

  useEffect(() => {
    if (!scrollToNewLabel.current) return;
    scrollToNewLabel.current = false;
    const list = labelsList.current;
    list?.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [labelOptions]);

  return (
    <>
      <p className={styles.dotsHint}>
        Click derecho sobre un pocillo etiquetado para resaltar todos los
        pocillos con la misma etiqueta
      </p>
      {/* A form, so Enter in the input adds the label too */}
      <form
        className={styles.newLabel}
        onSubmit={(e) => {
          e.preventDefault();
          addLabel();
        }}
      >
        <input
          type="text"
          aria-label="Nueva etiqueta"
          className={styles.newLabelInput}
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
        />
        <button
          type="submit"
          className={styles.newLabelButton}
          disabled={trimmedLabel === ""}
        >
          Agregar nueva etiqueta
        </button>
      </form>
      <div className={styles.dotsLayout}>
        <table className={styles.dots}>
          <thead>
            <tr>
              <th aria-label="Fila" />
              {COLUMNS.map((col) => (
                <th key={col} scope="col" className={styles.dotsHeader}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row, r) => (
              <tr key={row}>
                <th scope="row" className={styles.dotsHeader}>
                  {row}
                </th>
                {COLUMNS.map((col, c) => (
                  <td key={col} className={styles.dotCell}>
                    <button
                      type="button"
                      aria-label={`Pocillo ${row}${col}`}
                      title={labels[r][c] ?? undefined}
                      className={
                        isSelected(r, c) ? styles.selectedDot : styles.dot
                      }
                      // aria-disabled, not disabled: a disabled button gets
                      // no right-clicks, and they select its label
                      aria-disabled={!canLabel}
                      onClick={() => labelWell(r, c)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        // Only wells with a label that isn't already selected
                        if (labels[r][c] === null || isSelected(r, c)) return;
                        selectWellLabel(r, c);
                      }}
                    >
                      {isSelected(r, c) ? (
                        <Icon src={checkIcon} className={styles.checkIcon} />
                      ) : (
                        labels[r][c] !== null && (
                          <Icon src={tagIcon} className={styles.tagIcon} />
                        )
                      )}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <section aria-label="Etiquetas" className={styles.labelsSection}>
          <ul ref={labelsList} className={styles.labelsList}>
            {[...labelOptions].map((label) => (
              <li key={label} className={styles.labelRow}>
                <button
                  type="button"
                  aria-pressed={label === selectedLabel}
                  // The full label on hover: a long one is cut short
                  title={label}
                  className={
                    label === selectedLabel
                      ? styles.selectedLabelItem
                      : styles.labelItem
                  }
                  onClick={() => setSelectedLabel(label)}
                >
                  {label}
                </button>
                {setLabels && (
                  <button
                    type="button"
                    aria-label={`Eliminar la etiqueta ${label}`}
                    title="Eliminar etiqueta"
                    className={styles.deleteLabelButton}
                    onClick={() => deleteLabel(label)}
                  >
                    <Icon src={trashIcon} className={styles.deleteLabelIcon} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
};
