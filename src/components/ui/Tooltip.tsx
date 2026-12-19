import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";

export type TooltipPlacement = "top" | "right" | "bottom" | "left";

export interface TooltipProps {
  content: string;
  placement?: TooltipPlacement;
  delayMs?: number;
  disabled?: boolean;
  children: ReactNode;
}

const EASE_OUT_QUART = [0.22, 1, 0.36, 1] as const;

const POSITION_CLASSES: Record<TooltipPlacement, string> = {
  top: "bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2",
  right: "left-[calc(100%+10px)] top-1/2 -translate-y-1/2",
  bottom: "top-[calc(100%+8px)] left-1/2 -translate-x-1/2",
  left: "right-[calc(100%+10px)] top-1/2 -translate-y-1/2",
};

const INITIAL_OFFSET: Record<TooltipPlacement, { x?: number; y?: number }> = {
  top: { y: 4 },
  right: { x: -4 },
  bottom: { y: -4 },
  left: { x: 4 },
};

/** Etiqueta flotante sobria activada por hover o foco de teclado. */
export function Tooltip({
  content,
  placement = "top",
  delayMs = 220,
  disabled = false,
  children,
}: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<number | null>(null);

  function clearTimer() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function show() {
    if (disabled || !content) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      setVisible(true);
    }, delayMs);
  }

  function hide() {
    clearTimer();
    setVisible(false);
  }

  useEffect(() => clearTimer, []);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      <AnimatePresence>
        {visible ? (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, ...INITIAL_OFFSET[placement] }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, ...INITIAL_OFFSET[placement] }}
            transition={{ duration: 0.14, ease: EASE_OUT_QUART }}
            className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-[var(--radius-tooltip)] border border-[var(--tooltip-border)] bg-[var(--tooltip-bg)] px-2.5 py-1 text-[11.5px] font-medium text-[#f4f5f7] shadow-[var(--glass-shadow-sm)] ${POSITION_CLASSES[placement]}`}
          >
            {content}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}