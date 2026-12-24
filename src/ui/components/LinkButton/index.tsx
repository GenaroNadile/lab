import type { ReactNode } from "react";
import { Link } from "react-router";
import { styles } from "./LinkButton.styles";

type Props = {
  to: string | null;
  state?: unknown;
  disabledTitle?: string;
  children: ReactNode;
};

/** A link styled as a button. A link can't be disabled: while `to` is null it
 *  shows a look-alike that does nothing. */
export const LinkButton = ({ to, state, disabledTitle, children }: Props) =>
  to ? (
    <Link to={to} state={state} className={styles.button}>
      {children}
    </Link>
  ) : (
    <span
      aria-disabled="true"
      title={disabledTitle}
      className={styles.buttonDisabled}
    >
      {children}
    </span>
  );
