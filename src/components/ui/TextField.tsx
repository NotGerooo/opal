import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { CircleNotch, WarningCircle } from "@phosphor-icons/react";

export interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  hint?: string;
  error?: string;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
}

/** Campo de texto sobrio sin solapamientos ni recortes en estados de carga o bloqueo. */
export function TextField({
  label,
  hint,
  error,
  loading = false,
  disabled = false,
  leftIcon,
  rightSlot,
  id,
  className = "",
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const hasError = Boolean(error);

  const shellClasses = [
    "relative flex h-10 w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-[var(--radius-control)] border px-3 transition-[background-color,border-color,opacity] duration-[var(--duration-fast)] ease-[var(--ease-out-quart)]",
    hasError
      ? "border-[var(--state-error-border)] bg-[var(--state-error-bg)]"
      : "border-[var(--glass-border)] bg-[var(--control-bg)] hover:border-[var(--glass-border-strong)] hover:bg-[var(--control-bg-hover)] focus-within:border-[var(--glass-border-strong)] focus-within:bg-[var(--glass-bg-elevated)]",
    disabled ? "opacity-55 cursor-not-allowed" : loading ? "cursor-wait" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={inputId}
          className="truncate text-[12.5px] leading-tight font-medium text-[var(--text-secondary)]"
        >
          {label}
        </label>
      ) : null}

      <div className={shellClasses}>
        {leftIcon ? (
          <span className="flex h-4 w-4 shrink-0 items-center justify-center text-[var(--text-muted)]">
            {leftIcon}
          </span>
        ) : null}

        <input
          id={inputId}
          disabled={disabled || loading}
          aria-invalid={hasError || undefined}
          aria-busy={loading || undefined}
          aria-describedby={hint || error ? helperId : undefined}
          className="min-w-0 flex-1 bg-transparent py-0 text-[13.5px] leading-[1.25] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none disabled:cursor-not-allowed disabled:text-[var(--text-secondary)]"
          {...props}
        />

        {loading ? (
          <span className="flex h-4 w-4 shrink-0 items-center justify-center text-[var(--text-secondary)]">
            <CircleNotch size={14} weight="regular" className="animate-spin" />
          </span>
        ) : rightSlot ? (
          <span className="flex shrink-0 items-center justify-center">
            {rightSlot}
          </span>
        ) : null}
      </div>

      {hasError ? (
        <p
          id={helperId}
          className="flex items-start gap-1.5 text-[12px] leading-snug text-[var(--state-error)]"
        >
          <WarningCircle size={13} weight="regular" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={helperId} className="text-[12px] leading-snug text-[var(--text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}