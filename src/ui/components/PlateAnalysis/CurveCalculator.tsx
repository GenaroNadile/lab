import { useId, useState } from "react";
import type { CalibrationFit } from "./calibration";
import { formatNumber, withUnit } from "./constants";
import { isInRange } from "./range";
import { styles } from "./PlateAnalysis.styles";

type Props = {
  fit: CalibrationFit;
  /** Lowest and highest standard concentration: the calibrated range */
  range: { min: number; max: number };
  /** The concentrations' unit, when known */
  unit?: string;
};

/** The input's number, or null while it is empty or not a number */
const parse = (input: string) => {
  if (input.trim() === "") return null;
  const n = Number(input);
  return Number.isFinite(n) ? n : null;
};

/** Reads the calibration curve by hand: absorbance − blanks to concentration,
 *  and concentration to absorbance − blanks */
export const CurveCalculator = ({ fit, range, unit }: Props) => {
  const [absorbanceInput, setAbsorbanceInput] = useState("");
  const [concentrationInput, setConcentrationInput] = useState("");
  const absorbanceId = useId();
  const concentrationId = useId();

  const absorbance = parse(absorbanceInput);
  const concentration = parse(concentrationInput);

  const fromAbsorbance = absorbance === null ? null : fit.inverse(absorbance);
  const outsideStandards = (x: number) => !isInRange(x, range);

  const toAbsorbance =
    concentration === null || concentration < 0 ? null : fit.predict(concentration);

  return (
    <div className={styles.calculator}>
      <h3>Calculadora</h3>

      <div className={styles.calculatorRow}>
        <label htmlFor={absorbanceId}>Absorbancia − blancos</label>
        <input
          id={absorbanceId}
          type="number"
          step="any"
          className={styles.calculatorInput}
          value={absorbanceInput}
          onChange={(e) => setAbsorbanceInput(e.target.value)}
        />
        <span aria-hidden="true">→</span>
        <span>
          {withUnit("Concentración", unit)}:{" "}
          <output htmlFor={absorbanceId} className={styles.calculatorResult}>
            {absorbance === null
              ? "—"
              : fromAbsorbance === null
                ? "sin valor válido"
                : formatNumber(fromAbsorbance)}
          </output>
        </span>
        {absorbance !== null && fromAbsorbance === null && (
          <span className={styles.calculatorWarning}>
            La curva no da una concentración válida para esta absorbancia
          </span>
        )}
        {fromAbsorbance !== null && outsideStandards(fromAbsorbance) && (
          <span className={styles.calculatorWarning}>
            Extrapolado: fuera del rango de los estándares
          </span>
        )}
      </div>

      <div className={styles.calculatorRow}>
        <label htmlFor={concentrationId}>{withUnit("Concentración", unit)}</label>
        <input
          id={concentrationId}
          type="number"
          step="any"
          min="0"
          className={styles.calculatorInput}
          value={concentrationInput}
          onChange={(e) => setConcentrationInput(e.target.value)}
        />
        <span aria-hidden="true">→</span>
        <span>
          Absorbancia − blancos:{" "}
          <output htmlFor={concentrationId} className={styles.calculatorResult}>
            {toAbsorbance === null ? "—" : formatNumber(toAbsorbance)}
          </output>
        </span>
        {concentration !== null && concentration < 0 && (
          <span className={styles.calculatorWarning}>
            La concentración no puede ser negativa
          </span>
        )}
        {toAbsorbance !== null && concentration !== null && outsideStandards(concentration) && (
          <span className={styles.calculatorWarning}>
            Extrapolado: fuera del rango de los estándares
          </span>
        )}
      </div>
    </div>
  );
};
