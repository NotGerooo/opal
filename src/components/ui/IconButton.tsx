import type { ButtonHTMLAttributes, ReactNode } from "react";
import { CircleNotch } from "@phosphor-icons/react";
import { useSpecularPointer } from "../../hooks/useSpecularPointer";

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
  sm: "h-7.5 w-7.5 rounded-full",
  md: "h-9 w-9 rounded-full",
  lg: "h-10.5 w-10.5 rounded-full",
};

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  ghost:
    "bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)] active:bg-[var(--glass-bg-active)]",
  secondary:
    "opal-glass-control opal-specular text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] hover:border-[var(--glass-border-strong)] active:bg-[var(--glass-bg-active)]",
  primary:
    "opal-primary-rim bg-[var(--accent)] text-[var(--accent-contrast)] border border-transparent hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)]",
};

/** Botón circular para íconos con lente Liquid Glass y estados completos. */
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
  onPointerMove,
  onPointerLeave,
  ...props
}: IconButtonProps) {
  const isBlocked = disabled || loading;
  const specular = useSpecularPointer<HTMLButtonElement>(
    !isBlocked && variant === "secondary",
    onPointerMove,
    onPointerLeave,
  );

  const classes = [
    "relative inline-flex shrink-0 items-center justify-center overflow-hidden transition-[background-color,border-color,color,transform,opacity] duration-[var(--duration-fast)] ease-[var(--ease-out-quart)]",
    "active:scale-[0.94] disabled:pointer-events-none disabled:opacity-45",
    SIZE_CLASSES[size],
    VARIANT_CLASSES[variant],
    active && variant === "ghost"
      ? "!bg-[var(--glass-bg-active)] !text-[var(--text-primary)] !border-[var(--glass-border)]"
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
      onPointerMove={specular.onPointerMove}
      onPointerLeave={specular.onPointerLeave}
      {...props}
    >
      <span className="relative z-10 flex items-center justify-center">
        {loading ? (
          <CircleNotch size={size === "sm" ? 13 : 15} weight="regular" className="animate-spin" />
        ) : (
          icon
        )}
      </span>
    </button>
  );
}