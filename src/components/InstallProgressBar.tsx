import { AnimatePresence, motion } from "motion/react";
import { ArrowClockwise, WarningCircle, X } from "@phosphor-icons/react";
import { IconButton, ProgressBar } from "./ui";
import type { Messages } from "../i18n";

const EASE = [0.22, 1, 0.36, 1] as const;

export interface TaskProgressState {
  visible: boolean;
  label: string;
  percent: number;
  speedText: string;
  error: string | null;
  cancellable: boolean;
}

interface InstallProgressBarProps {
  state: TaskProgressState;
  messages: Messages;
  onCancel: () => void;
  onRetry: () => void;
  onDismiss: () => void;
}

export function InstallProgressBar({ state, messages, onCancel, onRetry, onDismiss }: InstallProgressBarProps) {
  return (
    <AnimatePresence>
      {state.visible ? (
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.985 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="pointer-events-auto absolute bottom-6 left-1/2 z-30 w-full max-w-[460px] -translate-x-1/2 px-4"
        >
          <div className={`opal-glass-elevated flex items-center gap-3.5 rounded-[var(--radius-surface)] px-4 py-3 ${state.error ? "!border-[var(--state-error-border)] !bg-[var(--state-error-bg)]" : ""}`}>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-start justify-between gap-3 text-[12px]">
                <span
                  title={state.error ?? state.label}
                  className={`flex min-w-0 items-center gap-1.5 font-medium ${state.error ? "text-[var(--state-error)]" : "text-[var(--text-primary)]"}`}
                >
                  {state.error ? <WarningCircle size={14} weight="regular" className="shrink-0" /> : null}
                  <span className={state.error ? "line-clamp-2" : "truncate"}>{state.error ?? state.label}</span>
                </span>
                {!state.error ? (
                  <span className="flex shrink-0 items-center gap-2 tabular-nums text-[var(--text-muted)]">
                    {state.speedText ? <span>{state.speedText}</span> : null}
                    <span>{Math.round(state.percent)}%</span>
                  </span>
                ) : null}
              </div>
              <ProgressBar value={state.percent} tone={state.error ? "error" : "default"} compact />
            </div>

            {state.error ? (
              <div className="flex shrink-0 items-center gap-1">
                <IconButton size="sm" variant="secondary" aria-label={messages.common.retry} title={messages.common.retry} onClick={onRetry} icon={<ArrowClockwise size={13} weight="regular" />} />
                <IconButton size="sm" variant="ghost" aria-label={messages.common.close} title={messages.common.close} onClick={onDismiss} icon={<X size={13} weight="regular" />} />
              </div>
            ) : state.cancellable ? (
              <IconButton size="sm" variant="ghost" aria-label={messages.common.cancel} title={messages.common.cancel} onClick={onCancel} icon={<X size={14} weight="regular" />} />
            ) : null}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}