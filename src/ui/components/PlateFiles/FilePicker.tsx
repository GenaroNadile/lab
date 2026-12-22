import { useState, type ChangeEvent } from "react";
import { PlateFormatError } from "./parsing/customTable";
import type { PlateRead } from "./parsing/findPlates";
import { readPlateFile, type PlateFile } from "./readPlateFile";
import { styles } from "./styles";

type Props = {
  title: string;
  data: PlateFile | null;
  onLoad: (data: PlateFile) => void;
  /** Index into data.reads of the plate in use */
  selected: number;
  onSelect: (index: number) => void;
  /** A second plate of the file, subtracted from the first; no field when
   *  left out */
  reference?: {
    /** Index into data.reads, or null for none */
    selected: number | null;
    onSelect: (index: number | null) => void;
  };
  /** Blocks picking a file, e.g. until a reader model is selected */
  disabled?: boolean;
  /** The selected reader's id: decides how the file is read */
  reader: string;
};

/** A plate's name in the lists */
const readName = ({ label, derived }: PlateRead) =>
  derived ? `${label} (calculado)` : label;

/** One file slot: a button to pick a reader's export and, when the file has
 *  several plates (reads, wavelengths, time points…), a list to pick one */
export const FilePicker = ({
  title,
  data,
  onLoad,
  selected,
  onSelect,
  reference,
  disabled = false,
  reader,
}: Props) => {
  const [error, setError] = useState<string | null>(null);

  const onChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    // Clear it, so picking the same file again still fires onChange
    input.value = "";
    if (!file) return;

    let loaded: PlateFile;
    try {
      loaded = await readPlateFile(file, reader);
    } catch (e) {
      // A custom table with the wrong layout says what's wrong and where
      setError(
        e instanceof PlateFormatError
          ? `"${file.name}": ${e.message}`
          : `No se pudo leer "${file.name}". ¿Es una exportación del lector?`,
      );
      return;
    }
    if (loaded.reads.length === 0) {
      setError(`No se encontró ninguna placa de 96 pocillos en "${file.name}".`);
      return;
    }
    onLoad(loaded);
    setError(null);
  };

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        {data && (
          // Long paths get cut with "…" on the left; the tooltip shows the
          // whole one. <bdi dir="ltr"> keeps the path itself left-to-right,
          // or rtl would move symbols like "C:\" or ".csv" around
          <span className={styles.filePath} title={data.filePath}>
            <bdi dir="ltr">{data.filePath}</bdi>
          </span>
        )}
      </div>

      {/* The native input is hidden: the label is the visible button and opens it */}
      {/* A disabled input doesn't open the dialog, even when its label is clicked */}
      <label
        className={disabled ? styles.buttonDisabled : styles.button}
        title={disabled ? "Primero seleccioná un lector de microplacas" : undefined}
      >
        {data ? "Cambiar archivo" : "Seleccionar archivo"}
        <input
          type="file"
          accept=".csv,.txt,.xlsx,.xls,.ods,.xml"
          className="sr-only"
          onChange={onChange}
          disabled={disabled}
        />
      </label>

      {data && data.reads.length > 1 && (
        <label className={styles.readField}>
          <span>Lectura ({data.reads.length})</span>
          <select
            className={styles.readSelect}
            value={selected}
            onChange={(e) => onSelect(Number(e.target.value))}
          >
            {data.reads.map((read, i) => (
              <option key={i} value={i}>
                {readName(read)}
              </option>
            ))}
          </select>
        </label>
      )}

      {data && reference && data.reads.length > 1 && (
        <label className={styles.readField}>
          <span>Restar referencia (opcional)</span>
          <select
            className={styles.readSelect}
            value={reference.selected ?? ""}
            onChange={(e) =>
              reference.onSelect(e.target.value === "" ? null : Number(e.target.value))
            }
          >
            <option value="">Ninguna</option>
            {data.reads.map(
              (read, i) =>
                // Subtracting a plate from itself would leave only zeros
                i !== selected && (
                  <option key={i} value={i}>
                    {readName(read)}
                  </option>
                ),
            )}
          </select>
        </label>
      )}
      {data && reference && data.reads.length === 1 && (
        <p className={styles.hint}>
          El archivo tiene una sola lectura: no hay una referencia para restar.
        </p>
      )}

      {error && <p className={styles.error}>{error}</p>}
    </section>
  );
};
