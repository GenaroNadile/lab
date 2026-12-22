import { useState } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router";
import { PlateAnalysis } from "../../../components/PlateAnalysis";
import type { CalculationsState } from "../../../components/PlateAnalysis/types";
import { createEmptyPlate, type Plate } from "../../../components/PlateTable/plate";
import { ASSAY_PARAM, findAssay } from "../assays";
import { styles } from "./Calculations.styles";

/** Calculations of a colorimetric assay. The URL says which one (?assay=bca):
 *  it decides the units, the fits and the fields shown. */
const ProteinAssayCalculations = () => {
  const [params] = useSearchParams();
  const assay = findAssay(params.get(ASSAY_PARAM));

  // Plate read from the files screen's "Calcular" link; null when this
  // screen was opened some other way
  const fromFiles = useLocation().state as CalculationsState | null;
  const [initialPlate] = useState<Plate>(
    () => fromFiles?.plate ?? createEmptyPlate(),
  );

  // No assay, or an unknown one: back to choosing it
  if (!assay) return <Navigate to="/ProteinAssay/files" replace />;

  return (
    <>
      <header className={styles.header}>
        <h2>{assay.name}</h2>
        <p className={styles.details}>
          {`Mide ${assay.analyte} a ${assay.wavelength} nm. Estándar habitual: ${assay.standard}.`}
        </p>
      </header>
      {/* key: another assay starts over, with its own units and fit */}
      <PlateAnalysis
        key={assay.id}
        initialPlate={initialPlate}
        curveOptions={assay.curve}
      />
    </>
  );
};

export default ProteinAssayCalculations;
