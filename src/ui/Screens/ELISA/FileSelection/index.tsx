import { useState } from "react";
import { Link } from "react-router";
import type { CalculationsState } from "../Calculations/types";
import { FilePicker } from "./FilePicker";
import { PlatePreview } from "./PlatePreview";
import { ReaderSelect } from "./ReaderSelect";
import type { PlateFile } from "./readPlateFile";
import { styles } from "./styles";

/** A file slot: the loaded file and which of its plates is in use */
type Slot = { file: PlateFile; read: number } | null;

/** The 8 × 12 plate in use in a slot: shown below the selectors and sent to
 *  the calculations screen. null until a file is loaded. */
const plateOf = (slot: Slot) => slot?.file.reads[slot.read]?.plate ?? null;

const FileSelection = () => {
  // Reader model the files come from ("" = none picked yet)
  const [reader, setReader] = useState("");
  const [first, setFirst] = useState<Slot>(null);
  const [second, setSecond] = useState<Slot>(null);

  // A new reader starts over with both slots empty
  const changeReader = (id: string) => {
    setReader(id);
    setFirst(null);
    setSecond(null);
  };

  // A new file starts on its first plate: the raw read, when it can tell
  const load = (setSlot: (slot: Slot) => void) => (file: PlateFile) =>
    setSlot({ file, read: 0 });
  const select = (slot: Slot, setSlot: (slot: Slot) => void) => (read: number) =>
    slot && setSlot({ ...slot, read });

  const firstPlate = plateOf(first);
  const secondPlate = plateOf(second);

  return (
    <div className={styles.container}>
      <ReaderSelect value={reader} onChange={changeReader} />

      <div className={styles.pickers}>
        {/* No files until a reader is picked: its model decides how to read them */}
        {/* key={reader}: a new reader remounts the pickers, which also clears
            any error message they were showing */}
        <FilePicker
          key={`1-${reader}`}
          title="Tabla 1"
          data={first?.file ?? null}
          onLoad={load(setFirst)}
          selected={first?.read ?? 0}
          onSelect={select(first, setFirst)}
          disabled={!reader}
          reader={reader}
        />
        <FilePicker
          key={`2-${reader}`}
          title="Tabla 2"
          data={second?.file ?? null}
          onLoad={load(setSecond)}
          selected={second?.read ?? 0}
          onSelect={select(second, setSecond)}
          disabled={!reader}
          reader={reader}
        />
        <PlatePreview plate={firstPlate} />
        <PlatePreview plate={secondPlate} />
      </div>

      <div className={styles.actions}>
        <Link to="/ELISA/calculations" className={styles.calculate}>
          ELISA con tablas vacias
        </Link>
        {firstPlate && secondPlate ? (
          <Link
            to="/ELISA/calculations"
            // Read on the calculations screen with useLocation().state
            state={
              {
                plate: firstPlate,
                secondPlate,
              } satisfies CalculationsState
            }
            className={styles.calculate}
          >
            Calcular
          </Link>
        ) : (
          // A link can't be disabled: until both files are loaded, show a
          // look-alike that does nothing
          <span aria-disabled="true" className={styles.calculateDisabled}>
            Calcular
          </span>
        )}
      </div>
    </div>
  );
};

export default FileSelection;
