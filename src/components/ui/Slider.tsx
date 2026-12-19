import { useId } from "react";
import { CircleNotch, WarningCircle } from "@phosphor-icons/react";

export interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  label?: string;
  hint?: string;
  formatValue?: (value: number) => string;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  className?: string;
}

/** Control deslizante monocromo sin degradados con pista sólida. */
export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  hint,
  formatValue,
  disabled = false,
  loading = false,
  error,
  className = "",
}: SliderProps) {
  const id = useId();
  const isBlocked = disabled || loading;
  const hasError = Boolean(error);
  const span = Math.max(1, max - min);
  const percent = Math.max(0, Math.min(100, ((value - min) / span) * 100));
  const displayValue = formatValue ? formatValue(value) : String(value);

  return (
    <div className={`flex w-full flex-col gap-2 ${className}`}>
      {label || formatValue ? (
        <div className="flex items-baseline justify-between gap-3">
          {label ? (
            <label
              htmlFor={id}
              className="text-[13.5px] font-medium text-[var(--text-primary)]"
            >
              {label}
            </label>
          ) : (
            <span />
          )}
          <span className="flex items-center gap-1.5 text-[12.5px] font-medium tabular-nums text-[var(--text-secondary)]">
            {loading ? (
              <CircleNotch size={12} weight="regular" className="animate-spin" />
            ) : null}
            {displayValue}
          </span>
        </div>
      ) : null}

      <div
        className={`relative flex h-5 items-center ${isBlocked ? "opacity-45" : ""}`}
      >
        <div className="h-[4px] w-full overflow-hidden rounded-full bg-[var(--control-track)]">
          <div
            className={`h-full rounded-full transition-[width] duration-[80ms] ${hasError ? "bg-[var(--state-error)]" : "bg-[var(--control-fill)]"}`}
            style={{ width: `${percent}%` }}
          />
        </div>

        <span
          aria-hidden="true"
          className={[
            "pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full border transition-transform duration-[var(--duration-fast)]",
            hasError
              ? "border-[var(--state-error)] bg-[var(--state-error)]"
              : "border-[var(--glass-border-strong)] bg-[var(--text-primary)]",
          ].join(" ")}
          style={{ left: `${percent}%` }}
        />

        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={isBlocked}
          aria-invalid={hasError || undefined}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </div>

      {hasError ? (
        <p className="flex items-center gap-1.5 text-[12px] text-[var(--state-error)]">
          <WarningCircle size={13} weight="regular" className="shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-[12px] text-[var(--text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}