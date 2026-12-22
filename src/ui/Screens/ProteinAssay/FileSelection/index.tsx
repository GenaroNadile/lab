import { useState } from "react";
import { PlateFileSelection } from "../../../components/PlateFiles";
import { styles } from "../../../components/PlateFiles/styles";
import { ASSAY_PARAM, ASSAYS, findAssay } from "../assays";

/** File selection of the colorimetric assays: which one it is, then its file */
const ProteinAssayFileSelection = () => {
  // "" = none picked yet
  const [assayId, setAssayId] = useState("");
  const assay = findAssay(assayId);

  return (
    <PlateFileSelection
      name={assay?.name ?? "Ensayo"}
      title={assay ? `Absorbancia a ${assay.wavelength} nm` : "Absorbancia"}
      // The calculations screen reads the assay from the URL
      calculationsPath={
        assay ? `/ProteinAssay/calculations?${ASSAY_PARAM}=${assay.id}` : null
      }
      missing="Primero seleccioná un ensayo"
    >
      <label className={styles.reader}>
        <span className={styles.selectLabel}>Ensayo</span>
        <select
          className={styles.readerSelect}
          value={assayId}
          onChange={(e) => setAssayId(e.target.value)}
        >
          <option value="" disabled>
            Seleccioná un ensayo
          </option>
          {ASSAYS.map(({ id, name, analyte, wavelength }) => (
            <option key={id} value={id}>
              {`${name}: ${analyte} (${wavelength} nm)`}
            </option>
          ))}
        </select>
      </label>
    </PlateFileSelection>
  );
};

export default ProteinAssayFileSelection;
