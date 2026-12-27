import { useState } from "react";
import { useLocation } from "react-router";
import { PlateAnalysis } from "../../../components/PlateAnalysis";
import type { CalculationsState } from "../../../components/PlateAnalysis/types";
import {
  createEmptyPlate,
  type Plate,
} from "../../../components/PlateTable/plate";

const ELISA = () => {
  // Plate read from the files screen's "Calcular" link; null when this
  // screen was opened some other way
  const fromFiles = useLocation().state as CalculationsState | null;
  const [initialPlate] = useState<Plate>(
    () => fromFiles?.plate ?? createEmptyPlate(),
  );

  return (
    <PlateAnalysis
      title="ELISA 96"
      initialPlate={initialPlate}
      showValuesMinusBlanks
    />
  );
};

export default ELISA;
