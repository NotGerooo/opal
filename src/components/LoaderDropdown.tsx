import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CaretDown, Check } from "@phosphor-icons/react";
import { LoaderMark } from "./ui";
import { LOADER_LIST, LOADER_META, type LoaderId } from "../lib/loaders";
import type { Messages } from "../i18n";

const EASE = [0.22, 1, 0.36, 1] as const;

interface LoaderDropdownProps {
  value: LoaderId;
  disabled?: boolean;
  messages: Messages;
  onChange: (loader: LoaderId) => void;
}

export function LoaderDropdown({ value, disabled = false, messages, onChange }: LoaderDropdownProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const current = LOADER_META[value];

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e: MouseEvent) => { if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative w-[144px]">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={messages.play.loaderLabel}
        onClick={() => setOpen((p) => !p)}
        className={[
          "opal-glass-control flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-control)] px-3 text-[13.5px] font-medium transition-[background-color,border-color,opacity] duration-[var(--duration-fast)] hover:border-[var(--glass-border-strong)] hover:bg-[var(--glass-bg-hover)] disabled:cursor-not-allowed disabled:opacity-45",
          open ? "!border-[var(--glass-border-strong)] !bg-[var(--glass-bg-active)]" : "",
        ].join(" ")}
      >
        <span className="flex min-w-0 items-center gap-2">
          <LoaderMark loader={current.id} size={15} />
          <span className="truncate" style={{ color: current.inkVar }}>{messages.loaders[current.id]}</span>
        </span>
        <CaretDown size={13} weight="regular" className={`shrink-0 text-[var(--text-muted)] transition-transform duration-[var(--duration-fast)] ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.985 }}
            transition={{ duration: 0.16, ease: EASE }}
            className="opal-glass-elevated absolute right-0 top-[calc(100%+8px)] z-40 w-[184px] overflow-hidden rounded-[var(--radius-dropdown)] p-1.5"
          >
            <div className="flex flex-col gap-0.5">
              {LOADER_LIST.map((item) => {
                const selected = item.id === value;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => { onChange(item.id); setOpen(false); }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-item)] px-2.5 py-2 text-left text-[13px] font-medium transition-colors ${selected ? "bg-[var(--glass-bg-active)]" : "hover:bg-[var(--glass-bg-hover)]"}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <LoaderMark loader={item.id} size={15} />
                      <span style={{ color: item.inkVar }}>{messages.loaders[item.id]}</span>
                    </span>
                    {selected ? <Check size={13} weight="regular" className="shrink-0 text-[var(--text-primary)]" /> : null}
                  </button>
                );
              })}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}