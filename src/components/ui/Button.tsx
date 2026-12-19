import type { ButtonHTMLAttributes, ReactNode } from "react";
import { CircleNotch } from "@phosphor-icons/react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  error?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3.5 text-[12.5px] gap-1.5 rounded-[var(--radius-pill)]",
  md: "h-9.5 px-4.5 text-[13.5px] gap-2 rounded-[var(--radius-pill)]",
  lg: "h-11 px-5.5 text-[14.5px] gap-2 rounded-[var(--radius-pill)]",
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "opal-primary-rim bg-[var(--accent)] text-[var(--accent-contrast)] border border-transparent hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)]",
  secondary:
    "opal-glass-control text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] hover:border-[var(--glass-border-strong)] active:bg-[var(--glass-bg-active)]",
  ghost:
    "bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)] active:bg-[var(--glass-bg-active)]",
  danger:
    "opal-glass-control !bg-[var(--state-error-bg)] !border-[var(--state-error-border)] text-[var(--state-error)] hover:!bg-[var(--state-error)] hover:text-[var(--text-inverse)] active:opacity-90",
};

/** Botón principal de Opal con estados completos y estética monocroma sobria. */
export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  error = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  type = "button",
  className = "",
  children,
  ...props
}: ButtonProps) {
  const isBlocked = disabled || loading;

  const classes = [
    "inline-flex shrink-0 items-center justify-center font-medium tracking-[-0.005em] transition-[background-color,border-color,color,transform,opacity] duration-[var(--duration-fast)] ease-[var(--ease-out-quart)]",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
    SIZE_CLASSES[size],
    VARIANT_CLASSES[variant],
    error && variant !== "danger"
      ? "!border-[var(--state-error-border)] !bg-[var(--state-error-bg)] !text-[var(--state-error)]"
      : "",
    loading ? "cursor-wait" : "cursor-pointer",
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      disabled={isBlocked}
      aria-busy={loading || undefined}
      aria-invalid={error || undefined}
      className={classes}
      {...props}
    >
      {loading ? (
        <CircleNotch size={size === "sm" ? 13 : 15} weight="regular" className="shrink-0 animate-spin" />
      ) : leftIcon ? (
        <span className="flex shrink-0 items-center">{leftIcon}</span>
      ) : null}
      <span className="truncate">{children}</span>
      {!loading && rightIcon ? (
        <span className="flex shrink-0 items-center">{rightIcon}</span>
      ) : null}
    </button>
  );
}