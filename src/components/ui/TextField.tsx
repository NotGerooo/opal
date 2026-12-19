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

/** Campo de texto sobrio con etiqueta, ayuda, error, carga y foco visible. */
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
    "flex h-10 items-center gap-2 rounded-[var(--radius-control)] border px-3 transition-[background-color,border-color,opacity] duration-[var(--duration-fast)] ease-[var(--ease-out-quart)]",
    hasError
      ? "border-[var(--state-error-border)] bg-[var(--state-error-bg)]"
      : "border-[var(--glass-border)] bg-[var(--control-bg)] hover:border-[var(--glass-border-strong)] hover:bg-[var(--control-bg-hover)] focus-within:border-[var(--glass-border-strong)] focus-within:bg-[var(--glass-bg-elevated)]",
    disabled ? "opacity-45 cursor-not-allowed" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={inputId}
          className="text-[12.5px] font-medium text-[var(--text-secondary)]"
        >
          {label}
        </label>
      ) : null}

      <div className={shellClasses}>
        {leftIcon ? (
          <span className="flex shrink-0 items-center text-[var(--text-muted)]">
            {leftIcon}
          </span>
        ) : null}

        <input
          id={inputId}
          disabled={disabled || loading}
          aria-invalid={hasError || undefined}
          aria-busy={loading || undefined}
          aria-describedby={hint || error ? helperId : undefined}
          className="h-full w-full min-w-0 bg-transparent text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none disabled:cursor-not-allowed"
          {...props}
        />

        {loading ? (
          <CircleNotch
            size={15}
            weight="regular"
            className="shrink-0 animate-spin text-[var(--text-muted)]"
          />
        ) : (
          rightSlot
        )}
      </div>

      {hasError ? (
        <p
          id={helperId}
          className="flex items-center gap-1.5 text-[12px] text-[var(--state-error)]"
        >
          <WarningCircle size={13} weight="regular" className="shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={helperId} className="text-[12px] text-[var(--text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}