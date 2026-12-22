import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { CalculationsState } from "../PlateAnalysis/types";
import { FilePicker } from "./FilePicker";
import { PlatePreview } from "./PlatePreview";
import { ReaderSelect } from "./ReaderSelect";
import { plateOf, type PlateSlot } from "./readPlateFile";
import { styles } from "./styles";

type Props = {
  /** The experiment's name, as shown to the user */
  name: string;
  /** Where the plate is sent; null while something is still to be chosen,
   *  which disables both ways of getting there */
  calculationsPath: string | null;
  /** What is missing while calculationsPath is null, shown as a tooltip */
  missing?: string;
  /** Heading of the file slot: what the file should hold */
  title: string;
  /** Lets the user subtract a second reading of the same file, e.g. 630 nm */
  withReference?: boolean;
  /** The experiment's own fields, above the reader */
  children?: ReactNode;
};

/** An experiment's first screen: picks the reader and the file with its plate,
 *  and opens the calculations with it */
export const PlateFileSelection = ({
  name,
  calculationsPath,
  missing,
  title,
  withReference = false,
  children,
}: Props) => {
  // Reader model the file comes from ("" = none picked yet)
  const [reader, setReader] = useState("");
  const [slot, setSlot] = useState<PlateSlot>(null);

  // A new reader starts over with no file
  const changeReader = (id: string) => {
    setReader(id);
    setSlot(null);
  };

  const plate = plateOf(slot);

  return (
    <div className={styles.container}>
      {children}
      <ReaderSelect value={reader} onChange={changeReader} />

      <div className={styles.picker}>
        {/* key={reader}: a new reader remounts the picker, which also clears
            any error message it was showing */}
        <FilePicker
          key={reader}
          title={title}
          data={slot?.file ?? null}
          // A new file starts on its first plate: the raw read, when it can tell
          onLoad={(file) => setSlot({ file, read: 0, reference: null })}
          selected={slot?.read ?? 0}
          onSelect={(read) =>
            slot &&
            setSlot({
              ...slot,
              read,
              // The reading in use can't also be its own reference
              reference: slot.reference === read ? null : slot.reference,
            })
          }
          reference={
            withReference
              ? {
                  selected: slot?.reference ?? null,
                  onSelect: (reference) => slot && setSlot({ ...slot, reference }),
                }
              : undefined
          }
          disabled={!reader}
          reader={reader}
        />
        <PlatePreview plate={plate} />
      </div>

      <div className={styles.actions}>
        {/* A link can't be disabled: while something is missing, show
            look-alikes that do nothing */}
        {calculationsPath ? (
          <Link to={calculationsPath} className={styles.calculate}>
            {name} con tabla vacía
          </Link>
        ) : (
          <span
            aria-disabled="true"
            title={missing}
            className={styles.calculateDisabled}
          >
            {name} con tabla vacía
          </span>
        )}
        {calculationsPath && plate ? (
          <Link
            to={calculationsPath}
            // Read on the calculations screen with useLocation().state
            state={{ plate } satisfies CalculationsState}
            className={styles.calculate}
          >
            Calcular
          </Link>
        ) : (
          <span
            aria-disabled="true"
            title={calculationsPath ? undefined : missing}
            className={styles.calculateDisabled}
          >
            Calcular
          </span>
        )}
      </div>
    </div>
  );
};
