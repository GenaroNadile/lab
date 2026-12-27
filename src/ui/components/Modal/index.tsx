import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { styles } from "./Modal.styles";

type Props = {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  className?: string;
  closeOnBackdropClick?: boolean;
  showCloseButton?: boolean;
  children: ReactNode;
};

export const Modal = ({
  open,
  onClose,
  title,
  className,
  closeOnBackdropClick = true,
  showCloseButton = true,
  children,
}: Props) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Don't let the page scroll behind the modal
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const onDialogClick = (e: MouseEvent<HTMLDialogElement>) => {
    if (closeOnBackdropClick && e.target === e.currentTarget) onClose();
  };

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label={typeof title === "string" ? title : undefined}
      onClick={onDialogClick}
      // Escape: let the parent close it, so `open` stays the source of truth
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {open && (
        <div className={twMerge(styles.panel, className)}>
          {title ? (
            <div className={styles.header}>
              <h2 className={styles.title}>{title}</h2>
              {showCloseButton && (
                <CloseButton className={styles.closeButton} onClose={onClose} />
              )}
            </div>
          ) : (
            showCloseButton && (
              <CloseButton
                className={twMerge(
                  styles.closeButton,
                  styles.closeButtonFloating,
                )}
                onClose={onClose}
              />
            )
          )}
          {children}
        </div>
      )}
    </dialog>
  );
};

const CloseButton = ({
  className,
  onClose,
}: {
  className: string;
  onClose: () => void;
}) => (
  <button
    type="button"
    aria-label="Cerrar"
    className={className}
    onClick={onClose}
  >
    ×
  </button>
);
