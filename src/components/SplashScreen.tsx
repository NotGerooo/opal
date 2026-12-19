import { motion } from "motion/react";
import { OpalMark } from "./OpalMark";
import { ProgressBar } from "./ui";

interface SplashScreenProps {
  label: string;
  appName: string;
}

const EASE_OUT_QUART = [0.22, 1, 0.36, 1] as const;

/** Pantalla de carga mínima al arrancar sin bloquear el primer pintado. */
export function SplashScreen({ label, appName }: SplashScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.32, ease: EASE_OUT_QUART }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center rounded-[var(--radius-window)] bg-[var(--bg-solid)]"
      role="status"
      aria-live="polite"
    >
      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.42, ease: EASE_OUT_QUART }}
        className="flex flex-col items-center gap-5"
      >
        <OpalMark className="h-9 w-9 text-[var(--text-primary)]" />

        <div className="flex flex-col items-center gap-3">
          <span className="font-display text-[19px] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
            {appName}
          </span>
          <div className="w-36">
            <ProgressBar indeterminate compact aria-label={label} />
          </div>
          <span className="text-[11.5px] tracking-[0.02em] text-[var(--text-muted)]">
            {label}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}