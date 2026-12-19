import type { HTMLAttributes, ReactNode } from "react";
import { useSpecularPointer } from "../../hooks/useSpecularPointer";

export type GlassVariant = "subtle" | "default" | "elevated";

export interface GlassSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  variant?: GlassVariant;
  interactive?: boolean;
  error?: boolean;
  disabled?: boolean;
  loading?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<GlassVariant, string> = {
  subtle: "opal-glass-subtle",
  default: "opal-glass",
  elevated: "opal-glass-elevated",
};

/** Superficie Liquid Glass con doble rim light, refracción y micro-reflejo óptico. */
export function GlassSurface({
  variant = "default",
  interactive = false,
  error = false,
  disabled = false,
  loading = false,
  className = "",
  onPointerMove,
  onPointerLeave,
  children,
  ...props
}: GlassSurfaceProps) {
  const specular = useSpecularPointer<HTMLDivElement>(
    !disabled,
    onPointerMove,
    onPointerLeave,
  );

  const stateClasses = [
    "relative",
    VARIANT_CLASSES[variant],
    !disabled ? "opal-specular" : "",
    "rounded-[var(--radius-surface)] transition-[background-color,border-color,opacity,transform] duration-[var(--duration-fast)] ease-[var(--ease-out-quart)]",
    interactive && !disabled
      ? "hover:border-[var(--glass-border-strong)] hover:bg-[var(--glass-bg-hover)] active:scale-[0.992]"
      : "",
    error
      ? "!border-[var(--state-error-border)] !bg-[var(--state-error-bg)]"
      : "",
    disabled ? "opacity-50 pointer-events-none" : "",
    loading ? "overflow-hidden" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={stateClasses}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      onPointerMove={specular.onPointerMove}
      onPointerLeave={specular.onPointerLeave}
      {...props}
    >
      {children}
      {loading ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-[var(--control-track)]"
        >
          <div className="opal-progress-indeterminate h-full w-1/3 bg-[var(--text-primary)] opacity-70" />
        </div>
      ) : null}
    </div>
  );
}