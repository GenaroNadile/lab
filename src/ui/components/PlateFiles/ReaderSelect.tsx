import { READERS, readerId } from "./readers";
import { styles } from "./styles";

type Props = {
  /** The selected reader's id (see readerId), or "" when none is picked */
  value: string;
  onChange: (id: string) => void;
};

/** Dropdown with the microplate reader models, grouped by manufacturer */
export const ReaderSelect = ({ value, onChange }: Props) => (
  <label className={styles.reader}>
    <span className={styles.selectLabel}>Lector de microplacas</span>
    <select
      className={styles.readerSelect}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="" disabled>
        Seleccioná un modelo
      </option>
      {READERS.map((group) => (
        <optgroup key={group.manufacturer} label={group.manufacturer}>
          {group.models.map((model) => (
            <option key={model} value={readerId(group, model)}>
              {model}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  </label>
);
