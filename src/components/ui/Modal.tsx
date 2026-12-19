import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "@phosphor-icons/react";
import { IconButton } from "./IconButton";

export type ModalSize = "sm" | "md" | "lg";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  closeLabel: string;
  size?: ModalSize;
  children: ReactNode;
  footer?: ReactNode;
}

const EASE_OUT_QUART = [0.22, 1, 0.36, 1] as const;

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: "max-w-[380px]",
  md: "max-w-[460px]",
  lg: "max-w-[580px]",
};

/** Diálogo modal Liquid Glass con refracción profunda y cierre por Escape. */
export function Modal({
  open,
  onClose,
  title,
  description,
  closeLabel,
  size = "md",
  children,
  footer,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return undefined;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const portalTarget =
    typeof document !== "undefined"
      ? document.getElementById("opal-modal-root") ?? document.body
      : null;

  if (!portalTarget) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descriptionId : undefined}
        >
          <motion.button
            type="button"
            aria-label={closeLabel}
            tabIndex={-1}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT_QUART }}
            onClick={onClose}
            className="absolute inset-0 bg-[var(--overlay-bg)] backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.24, ease: EASE_OUT_QUART }}
            className={`opal-glass-elevated relative z-10 flex w-full flex-col rounded-[var(--radius-modal)] ${SIZE_CLASSES[size]}`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--divider-color)] px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <h2
                  id={titleId}
                  className="font-display text-[17px] font-medium tracking-[-0.015em] text-[var(--text-primary)]"
                >
                  {title}
                </h2>
                {description ? (
                  <p
                    id={descriptionId}
                    className="text-[12.5px] text-[var(--text-muted)]"
                  >
                    {description}
                  </p>
                ) : null}
              </div>

              <IconButton
                size="sm"
                variant="secondary"
                aria-label={closeLabel}
                title={closeLabel}
                onClick={onClose}
                icon={<X size={13} weight="regular" />}
              />
            </div>

            <div className="px-5 py-4 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              {children}
            </div>

            {footer ? (
              <div className="flex items-center justify-end gap-2 border-t border-[var(--divider-color)] px-5 py-3.5">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    portalTarget,
  );
}