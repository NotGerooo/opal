import { useId } from "react";
import { motion } from "motion/react";
import { CircleNotch, WarningCircle } from "@phosphor-icons/react";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  className?: string;
}

/** Interruptor Liquid Glass con pista refractiva y perilla esculpida. */
export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  loading = false,
  error,
  className = "",
}: SwitchProps) {
  const id = useId();
  const isBlocked = disabled || loading;
  const hasError = Boolean(error);

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div className="flex items-center justify-between gap-4">
        {label || description ? (
          <label
            htmlFor={id}
            className={`flex flex-col gap-0.5 ${isBlocked ? "opacity-50" : "cursor-pointer"}`}
          >
            {label ? (
              <span className="text-[13.5px] font-medium text-[var(--text-primary)]">
                {label}
              </span>
            ) : null}
            {description ? (
              <span className="text-[12px] text-[var(--text-muted)]">
                {description}
              </span>
            ) : null}
          </label>
        ) : null}

        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          aria-busy={loading || undefined}
          aria-invalid={hasError || undefined}
          disabled={isBlocked}
          onClick={() => onChange(!checked)}
          className={[
            "relative flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-[background-color,border-color,opacity,box-shadow] duration-[var(--duration-fast)] ease-[var(--ease-out-quart)]",
            hasError
              ? "border border-[var(--state-error-border)] bg-[var(--state-error-bg)]"
              : checked
                ? "opal-primary-rim border border-transparent bg-[var(--accent)]"
                : "opal-glass-control hover:bg-[var(--glass-bg-hover)]",
            isBlocked ? "opacity-45 cursor-not-allowed" : "cursor-pointer",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <motion.span
            layout
            transition={{ type: "spring", stiffness: 520, damping: 36 }}
            className={[
              "flex h-4.5 w-4.5 items-center justify-center rounded-full shadow-[var(--glass-shadow-sm)]",
              checked
                ? "ml-auto bg-[var(--accent-contrast)]"
                : "ml-0 bg-[var(--text-primary)]",
              hasError && !checked ? "!bg-[var(--state-error)]" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {loading ? (
              <CircleNotch
                size={10}
                weight="regular"
                className={`animate-spin ${checked ? "text-[var(--accent)]" : "text-[var(--accent-contrast)]"}`}
              />
            ) : null}
          </motion.span>
        </button>
      </div>

      {hasError ? (
        <p className="flex items-center gap-1.5 text-[12px] text-[var(--state-error)]">
          <WarningCircle size={13} weight="regular" className="shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}