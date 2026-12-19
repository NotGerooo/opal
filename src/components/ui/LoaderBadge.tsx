import { LOADER_META, type LoaderId } from "../../lib/loaders";

export interface LoaderMarkProps {
  loader: LoaderId;
  size?: number;
  className?: string;
}

/** Marcas geométricas propias y mínimas para los 5 loaders soportados. */
export function LoaderMark({ loader, size = 14, className = "" }: LoaderMarkProps) {
  const color = LOADER_META[loader].colorVar;

  switch (loader) {
    case "vanilla":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect
            x="2.5"
            y="2.5"
            width="11"
            height="11"
            rx="2.5"
            stroke={color}
            strokeWidth="1.6"
          />
          <rect x="6" y="6" width="4" height="4" rx="1" fill={color} />
        </svg>
      );
    case "fabric":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M3 12.5L6.5 3.5H13L9.5 12.5H3Z"
            stroke={color}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M5 8H11" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "forge":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M2.5 5.5H13.5L11.5 8.5H9.5V11L11.5 12.5H4.5L6.5 11V8.5H4.5L2.5 5.5Z"
            stroke={color}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "neoforge":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M8 2L13 5V11L8 14L3 11V5L8 2Z"
            stroke={color}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M8 5.4V10.6M5.5 7.2L8 5.4L10.5 7.2"
            stroke={color}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "quilt":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect x="2.5" y="2.5" width="5" height="5" rx="1.2" fill={color} />
          <rect x="8.5" y="2.5" width="5" height="5" rx="1.2" stroke={color} strokeWidth="1.35" />
          <rect x="2.5" y="8.5" width="5" height="5" rx="1.2" stroke={color} strokeWidth="1.35" />
          <rect x="8.5" y="8.5" width="5" height="5" rx="1.2" fill={color} fillOpacity="0.6" />
        </svg>
      );
  }
}

export interface LoaderBadgeProps {
  loader: LoaderId;
  label: string;
  active?: boolean;
  className?: string;
}

export function LoaderBadge({
  loader,
  label,
  active = false,
  className = "",
}: LoaderBadgeProps) {
  const meta = LOADER_META[loader];
  return (
    <span
      className={[
        "inline-flex items-center gap-2 rounded-[var(--radius-item)] border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors duration-[var(--duration-fast)]",
        active
          ? "border-[var(--glass-border-strong)] bg-[var(--glass-bg-elevated)] text-[var(--text-primary)]"
          : "border-[var(--glass-border)] bg-[var(--control-bg)] text-[var(--text-secondary)]",
        className,
      ].join(" ")}
    >
      <LoaderMark loader={loader} size={14} />
      <span style={{ color: active ? meta.inkVar : undefined }}>{label}</span>
    </span>
  );
}