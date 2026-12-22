import { useState } from "react";
import { useLocation } from "react-router";
import type { CalculationsState } from "../../../components/PlateAnalysis/types";
import { PlateTable } from "../../../components/PlateTable";
import {
  createEmptyPlate,
  withWell,
  type Plate,
} from "../../../components/PlateTable/plate";
import { styles } from "./Calculations.styles";

/** MTT cell viability assay. For now it only shows the plate: the viability
 *  and the IC50 are still to be added. */
const MTTCalculations = () => {
  // Plate read from the files screen's "Calcular" link, its reference already
  // subtracted; null when this screen was opened some other way
  const fromFiles = useLocation().state as CalculationsState | null;
  const [plate, setPlate] = useState<Plate>(
    () => fromFiles?.plate ?? createEmptyPlate(),
  );

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>MTT</h2>
      <p role="note" className={styles.pending}>
        Los cálculos de viabilidad e IC50 todavía no están disponibles.
      </p>
      <PlateTable
        plate={plate}
        isBlank={() => false}
        onWellChange={(well, input) =>
          setPlate((prev) => withWell(prev, well, input))
        }
      />
    </div>
  );
};

export default MTTCalculations;
