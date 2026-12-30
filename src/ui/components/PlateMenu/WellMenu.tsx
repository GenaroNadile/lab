import { useEffect, useRef } from "react";
import { styles } from "./PlateMenu.styles";

export type MenuItem = {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
};

type Props = {
  /** Where to open it: the mouse position of the right-click */
  x: number;
  y: number;
  items: MenuItem[];
  onClose: () => void;
};

/** Right-click menu. Closes on a click outside it, Escape, scroll or resize. */
export const WellMenu = ({ x, y, items, onClose }: Props) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Focus the first option, so the keyboard works right away
    ref.current?.querySelector<HTMLElement>("button:enabled")?.focus();

    // mousedown (not click) so a right-click on another well closes this menu
    // before that well opens its own
    const onMouseDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onClose);
    window.addEventListener("scroll", onClose, true);
    return () => {
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("scroll", onClose, true);
    };
  }, [onClose]);

  return (
    <div ref={ref} role="menu" className={styles.menu} style={{ left: x, top: y }}>
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          role="menuitem"
          disabled={item.disabled}
          className={styles.menuItem}
          onClick={() => {
            item.onSelect();
            onClose();
          }}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
};
