import type { ButtonHTMLAttributes, ReactNode } from "react";
import { CircleNotch } from "@phosphor-icons/react";

export type IconButtonVariant = "ghost" | "secondary" | "primary";
export type IconButtonSize = "sm" | "md" | "lg";

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: ReactNode;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  active?: boolean;
  loading?: boolean;
  error?: boolean;
  "aria-label": string;
}

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: "h-7 w-7 rounded-[var(--radius-item)]",
  md: "h-9 w-9 rounded-[var(--radius-control)]",
  lg: "h-10.5 w-10.5 rounded-[var(--radius-control)]",
};

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  ghost:
    "bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)] active:bg-[var(--glass-bg-active)]",
  secondary:
    "bg-[var(--control-bg)] text-[var(--text-primary)] border border-[var(--glass-border)] hover:bg-[var(--control-bg-hover)] hover:border-[var(--glass-border-strong)] active:bg-[var(--glass-bg-active)]",
  primary:
    "bg-[var(--accent)] text-[var(--accent-contrast)] border border-transparent hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)]",
};

/** Botón cuadrado para íconos con estados completos y etiqueta accesible. */
export function IconButton({
  icon,
  variant = "ghost",
  size = "md",
  active = false,
  loading = false,
  error = false,
  disabled = false,
  type = "button",
  className = "",
  ...props
}: IconButtonProps) {
  const isBlocked = disabled || loading;

  const classes = [
    "inline-flex shrink-0 items-center justify-center transition-[background-color,border-color,color,transform,opacity] duration-[var(--duration-fast)] ease-[var(--ease-out-quart)]",
    "active:scale-[0.95] disabled:pointer-events-none disabled:opacity-45",
    SIZE_CLASSES[size],
    VARIANT_CLASSES[variant],
    active && variant === "ghost"
      ? "!bg-[var(--glass-bg-active)] !text-[var(--text-primary)]"
      : "",
    error
      ? "!border-[var(--state-error-border)] !bg-[var(--state-error-bg)] !text-[var(--state-error)]"
      : "",
    loading ? "cursor-wait" : "cursor-pointer",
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
      aria-pressed={active || undefined}
      className={classes}
      {...props}
    >
      {loading ? (
        <CircleNotch size={size === "sm" ? 13 : 15} weight="regular" className="animate-spin" />
      ) : (
        icon
      )}
    </button>
  );
}