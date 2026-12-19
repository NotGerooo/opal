import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CaretDown,
  Check,
  CircleNotch,
  MagnifyingGlass,
  WarningCircle,
} from "@phosphor-icons/react";
import { useSpecularPointer } from "../../hooks/useSpecularPointer";

const EASE_OUT_QUART = [0.22, 1, 0.36, 1] as const;

export interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  icon?: ReactNode;
  accentColor?: string;
  disabled?: boolean;
}

export interface DropdownProps<T extends string = string> {
  label?: string;
  value: T | null;
  options: readonly DropdownOption<T>[];
  onChange: (value: T) => void;
  placeholder: string;
  searchPlaceholder?: string;
  noResultsText?: string;
  searchable?: boolean;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  placement?: "down" | "up";
  className?: string;
}

/** Selector desplegable Liquid Glass con lente refractiva, búsqueda y teclado. */
export function Dropdown<T extends string = string>({
  label,
  value,
  options,
  onChange,
  placeholder,
  searchPlaceholder = "",
  noResultsText = "—",
  searchable = false,
  disabled = false,
  loading = false,
  error,
  placement = "down",
  className = "",
}: DropdownProps<T>) {
  const controlId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);

  const selected = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!searchable || !trimmed) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(trimmed) ||
        (opt.description?.toLowerCase().includes(trimmed) ?? false),
    );
  }, [options, query, searchable]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }

    const selectedIdx = filtered.findIndex((opt) => opt.value === value);
    setHighlighted(selectedIdx >= 0 ? selectedIdx : 0);

    if (searchable) {
      const timer = window.setTimeout(() => {
        searchRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [open, searchable, value]);

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function selectOption(opt: DropdownOption<T>) {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (disabled || loading) return;

    if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      setOpen(true);
      return;
    }

    if (!open) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlighted((prev) =>
        filtered.length === 0 ? 0 : (prev + 1) % filtered.length,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((prev) =>
        filtered.length === 0
          ? 0
          : (prev - 1 + filtered.length) % filtered.length,
      );
    } else if (event.key === "Enter" && filtered[highlighted]) {
      event.preventDefault();
      selectOption(filtered[highlighted]);
    }
  }

  const hasError = Boolean(error);
  const isBlocked = disabled || loading;
  const triggerSpecular = useSpecularPointer<HTMLButtonElement>(!isBlocked);

  const triggerClasses = [
    "relative flex h-10 w-full items-center justify-between gap-2 overflow-hidden rounded-[var(--radius-control)] px-3 text-left text-[13.5px] transition-[background-color,border-color,opacity] duration-[var(--duration-fast)] ease-[var(--ease-out-quart)]",
    hasError
      ? "border border-[var(--state-error-border)] bg-[var(--state-error-bg)]"
      : "opal-glass-control opal-specular hover:border-[var(--glass-border-strong)] hover:bg-[var(--glass-bg-hover)]",
    open && !hasError ? "!border-[var(--glass-border-strong)] !bg-[var(--glass-bg-active)]" : "",
    isBlocked ? "opacity-45 cursor-not-allowed" : "cursor-pointer",
  ]
    .filter(Boolean)
    .join(" ");

  const menuPosition =
    placement === "up" ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]";

  return (
    <div ref={rootRef} className={`relative flex w-full flex-col gap-1.5 ${className}`}>
      {label ? (
        <label
          htmlFor={controlId}
          className="text-[12.5px] font-medium text-[var(--text-secondary)]"
        >
          {label}
        </label>
      ) : null}

      <button
        id={controlId}
        type="button"
        disabled={isBlocked}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-busy={loading || undefined}
        aria-invalid={hasError || undefined}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        onPointerMove={triggerSpecular.onPointerMove}
        onPointerLeave={triggerSpecular.onPointerLeave}
        className={triggerClasses}
      >
        <span className="relative z-10 flex min-w-0 items-center gap-2">
          {selected?.accentColor ? (
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: selected.accentColor }}
            />
          ) : null}
          {selected?.icon ? (
            <span className="flex shrink-0 items-center text-[var(--text-secondary)]">
              {selected.icon}
            </span>
          ) : null}
          <span
            className={`truncate ${selected ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"}`}
          >
            {selected ? selected.label : placeholder}
          </span>
        </span>

        {loading ? (
          <CircleNotch
            size={14}
            weight="regular"
            className="relative z-10 shrink-0 animate-spin text-[var(--text-muted)]"
          />
        ) : (
          <CaretDown
            size={14}
            weight="regular"
            className={`relative z-10 shrink-0 text-[var(--text-muted)] transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out-quart)] ${open ? "rotate-180" : ""}`}
          />
        )}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: placement === "up" ? 6 : -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: placement === "up" ? 4 : -4, scale: 0.985 }}
            transition={{ duration: 0.18, ease: EASE_OUT_QUART }}
            className={`opal-glass-elevated absolute left-0 right-0 z-40 overflow-hidden rounded-[var(--radius-dropdown)] p-1.5 ${menuPosition}`}
          >
            {searchable ? (
              <div className="mb-1.5 flex h-8.5 items-center gap-2 rounded-[var(--radius-item)] border border-[var(--glass-border)] bg-[var(--control-bg)] px-2.5">
                <MagnifyingGlass
                  size={13}
                  weight="regular"
                  className="shrink-0 text-[var(--text-muted)]"
                />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setHighlighted(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={searchPlaceholder}
                  className="w-full bg-transparent text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none"
                />
              </div>
            ) : null}

            <div
              role="listbox"
              className="opal-scroll flex max-h-52 flex-col gap-0.5 overflow-y-auto"
            >
              {filtered.length === 0 ? (
                <div className="px-2.5 py-3 text-center text-[12.5px] text-[var(--text-muted)]">
                  {noResultsText}
                </div>
              ) : (
                filtered.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isHighlighted = idx === highlighted;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={opt.disabled}
                      onMouseEnter={() => setHighlighted(idx)}
                      onClick={() => selectOption(opt)}
                      className={[
                        "flex w-full items-center justify-between gap-2 rounded-[var(--radius-item)] px-2.5 py-2 text-left text-[13px] transition-colors duration-[var(--duration-instant)]",
                        isHighlighted
                          ? "bg-[var(--glass-bg-hover)] text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)]",
                        isSelected ? "font-medium text-[var(--text-primary)]" : "",
                        opt.disabled
                          ? "opacity-40 cursor-not-allowed"
                          : "cursor-pointer",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {opt.accentColor ? (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: opt.accentColor }}
                          />
                        ) : null}
                        {opt.icon ? (
                          <span className="flex shrink-0 items-center">
                            {opt.icon}
                          </span>
                        ) : null}
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate">{opt.label}</span>
                          {opt.description ? (
                            <span className="truncate text-[11px] font-normal text-[var(--text-muted)]">
                              {opt.description}
                            </span>
                          ) : null}
                        </span>
                      </span>

                      {isSelected ? (
                        <Check
                          size={13}
                          weight="regular"
                          className="shrink-0 text-[var(--text-primary)]"
                        />
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {hasError ? (
        <p className="flex items-center gap-1.5 text-[12px] text-[var(--state-error)]">
          <WarningCircle size={13} weight="regular" className="shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}