import { styles } from "./PlateTable.styles";

type Props = {
  label: string | null;
  /** The well's dilution or concentration */
  tag: string | null;
};

/** A well's label and tag, small along the top of the well: a long label is
 *  cut short, the tag never is. aria-hidden: the well already says them, in
 *  its title or its input's label */
export const WellTag = ({ label, tag }: Props) => {
  if (label === null && tag === null) return null;
  return (
    <span aria-hidden="true" className={styles.wellTag}>
      {label !== null && <span className={styles.wellTagLabel}>{label}</span>}
      {tag !== null && <span className={styles.wellTagValue}>{tag}</span>}
    </span>
  );
};
