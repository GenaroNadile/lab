import { useState, type ReactNode } from "react";
import { LinkButton } from "../LinkButton";
import type { CalculationsState } from "../PlateAnalysis/types";
import { PlateTable } from "../PlateTable";
import { createEmptyPlate, withWell, type Plate } from "../PlateTable/plate";
import { FilePicker } from "./FilePicker";
import { countValues } from "./parsing/cells";
import { PlatePreview } from "./PlatePreview";
import { ReaderSelect } from "./ReaderSelect";
import { plateOf, type PlateSlot } from "./readPlateFile";
import { CUSTOM_TABLE_ID } from "./readers";
import { styles } from "./styles";

type Props = {
  name: string;
  calculationsPath: string | null;
  missing?: string;
  title: string;
  withReference?: boolean;
  withConcentrations?: boolean;
  children?: ReactNode;
};

// Selects assay and plate file
export const PlateFileSelection = ({
  name,
  calculationsPath,
  missing,
  title,
  withReference = false,
  withConcentrations = false,
  children,
}: Props) => {
  const [reader, setReader] = useState("");
  const [slot, setSlot] = useState<PlateSlot>(null);
  const [concentrationsSlot, setConcentrationsSlot] = useState<PlateSlot>(null);
  // Editable: filled from the file, or typed by hand when there is none
  const [concentrations, setConcentrations] = useState<Plate>(createEmptyPlate);

  /** A concentrations file, or another of its reads, replaces what was typed */
  const changeConcentrationsSlot = (next: PlateSlot) => {
    setConcentrationsSlot(next);
    setConcentrations(plateOf(next) ?? createEmptyPlate());
  };

  // A new reader starts over with no file
  const changeReader = (id: string) => {
    setReader(id);
    setSlot(null);
  };

  const plate = plateOf(slot);
  const hasConcentrations = countValues(concentrations) > 0;

  return (
    <div className={styles.container}>
      {children}
      <ReaderSelect value={reader} onChange={changeReader} />

      <div className={styles.picker}>
        {/* key={reader}: clears errors when changing reader*/}
        <FilePicker
          key={reader}
          title={title}
          data={slot?.file ?? null}
          onLoad={(file) => setSlot({ file, read: 0, reference: null })}
          selected={slot?.read ?? 0}
          onSelect={(read) =>
            slot &&
            setSlot({
              ...slot,
              read,
              // If the reference is selected as main file then we clear reference
              reference: slot.reference === read ? null : slot.reference,
            })
          }
          reference={
            withReference
              ? {
                  selected: slot?.reference ?? null,
                  onSelect: (reference) =>
                    slot && setSlot({ ...slot, reference }),
                }
              : undefined
          }
          disabled={!reader}
          reader={reader}
        />
        <PlatePreview plate={plate} />
      </div>

      {withConcentrations && (
        <div className={styles.picker}>
          <FilePicker
            title="Concentraciones (opcional)"
            description="Tabla con las filas A-H y las columnas 1-12: la concentración de cada pocillo. Los pocillos vacíos no tienen concentración. También se pueden escribir en la tabla."
            data={concentrationsSlot?.file ?? null}
            onLoad={(file) =>
              changeConcentrationsSlot({ file, read: 0, reference: null })
            }
            selected={concentrationsSlot?.read ?? 0}
            onSelect={(read) =>
              concentrationsSlot &&
              changeConcentrationsSlot({ ...concentrationsSlot, read })
            }
            reader={CUSTOM_TABLE_ID}
          />
          <PlateTable
            plate={concentrations}
            isBlank={() => false}
            onWellChange={(well, input) =>
              setConcentrations((prev) => withWell(prev, well, input))
            }
          />
        </div>
      )}

      <div className={styles.actions}>
        <LinkButton to={calculationsPath} disabledTitle={missing}>
          {name} con tabla vacía
        </LinkButton>
        <LinkButton
          to={plate ? calculationsPath : null}
          state={
            plate &&
            ({
              plate,
              ...(hasConcentrations && { concentrations }),
            } satisfies CalculationsState)
          }
          disabledTitle={calculationsPath ? undefined : missing}
        >
          Calcular
        </LinkButton>
      </div>
    </div>
  );
};
