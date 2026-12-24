import { useState, type ChangeEvent } from "react";
import { PlateFormatError } from "./parsing/customTable";
import type { PlateRead } from "./parsing/findPlates";
import { readPlateFile, type PlateFile } from "./readPlateFile";
import { styles } from "./styles";

type Props = {
  title: string;
  description?: string;
  data: PlateFile | null;
  onLoad: (data: PlateFile) => void;
  selected: number;
  onSelect: (index: number) => void;
  reference?: {
    selected: number | null;
    onSelect: (index: number | null) => void;
  };
  disabled?: boolean;
  reader: string;
};

const readName = ({ label, derived }: PlateRead) =>
  derived ? `${label} (calculado)` : label;

export const FilePicker = ({
  title,
  description,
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
    input.value = "";
    if (!file) return;

    let loaded: PlateFile;
    try {
      loaded = await readPlateFile(file, reader);
    } catch (e) {
      setError(
        e instanceof PlateFormatError
          ? `"${file.name}": ${e.message}`
          : `No se pudo leer "${file.name}". ¿Es una exportación del lector?`,
      );
      return;
    }
    if (loaded.reads.length === 0) {
      setError(
        `No se encontró ninguna placa de 96 pocillos en "${file.name}".`,
      );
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
          <span className={styles.filePath} title={data.filePath}>
            <bdi dir="ltr">{data.filePath}</bdi>
          </span>
        )}
      </div>
      {description && <p className={styles.hint}>{description}</p>}

      <label
        className={disabled ? styles.buttonDisabled : styles.button}
        title={
          disabled ? "Primero seleccioná un lector de microplacas" : undefined
        }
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
              reference.onSelect(
                e.target.value === "" ? null : Number(e.target.value),
              )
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
