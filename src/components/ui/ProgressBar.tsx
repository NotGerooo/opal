import { CheckCircle, WarningCircle } from "@phosphor-icons/react";

export type ProgressTone = "default" | "success" | "error";

export interface ProgressBarProps {
  value?: number;
  indeterminate?: boolean;
  label?: string;
  statusText?: string;
  tone?: ProgressTone;
  compact?: boolean;
  className?: string;
}

/** Barra de progreso delgada con modos determinado, indeterminado, éxito y error. */
export function ProgressBar({
  value = 0,
  indeterminate = false,
  label,
  statusText,
  tone = "default",
  compact = false,
  className = "",
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const fillClass =
    tone === "error"
      ? "bg-[var(--state-error)]"
      : tone === "success"
        ? "bg-[var(--state-success)]"
        : "bg-[var(--control-fill)]";

  return (
    <div className={`flex w-full flex-col gap-1.5 ${className}`}>
      {label || statusText ? (
        <div className="flex items-center justify-between gap-3 text-[12px]">
          <span className="flex min-w-0 items-center gap-1.5 font-medium text-[var(--text-secondary)]">
            {tone === "error" ? (
              <WarningCircle
                size={13}
                weight="regular"
                className="shrink-0 text-[var(--state-error)]"
              />
            ) : tone === "success" ? (
              <CheckCircle
                size={13}
                weight="regular"
                className="shrink-0 text-[var(--state-success)]"
              />
            ) : null}
            <span
              className={`truncate ${tone === "error" ? "text-[var(--state-error)]" : ""}`}
            >
              {label}
            </span>
          </span>

          {statusText ? (
            <span className="shrink-0 tabular-nums text-[var(--text-muted)]">
              {statusText}
            </span>
          ) : !indeterminate ? (
            <span className="shrink-0 tabular-nums text-[var(--text-muted)]">
              {Math.round(clamped)}%
            </span>
          ) : null}
        </div>
      ) : null}

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={indeterminate ? undefined : Math.round(clamped)}
        className={`relative w-full overflow-hidden rounded-full bg-[var(--control-track)] ${compact ? "h-[2px]" : "h-[4px]"}`}
      >
        {indeterminate ? (
          <div
            className={`opal-progress-indeterminate h-full w-[30%] rounded-full ${fillClass}`}
          />
        ) : (
          <div
            className={`h-full rounded-full transition-[width] duration-[var(--duration-normal)] ease-[var(--ease-out-quart)] ${fillClass}`}
            style={{ width: `${clamped}%` }}
          />
        )}
      </div>
    </div>
  );
}