import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CaretDown, Check, CircleNotch, MagnifyingGlass } from "@phosphor-icons/react";
import { instanceKey, type VersionEntry } from "../lib/versions";
import type { LoaderId } from "../lib/loaders";
import type { Messages } from "../i18n";

const EASE = [0.22, 1, 0.36, 1] as const;

interface VersionDropdownProps {
  versions: VersionEntry[];
  value: string | null;
  activeLoader: LoaderId;
  installedKeys: string[];
  loading: boolean;
  disabled?: boolean;
  messages: Messages;
  onChange: (versionId: string) => void;
}

export function VersionDropdown({
  versions, value, activeLoader, installedKeys, loading, disabled = false, messages, onChange,
}: VersionDropdownProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showSnapshots, setShowSnapshots] = useState(false);
  const [showOld, setShowOld] = useState(false);
  const installedSet = useMemo(() => new Set(installedKeys), [installedKeys]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return versions
      .filter((e) => e.type === "release" ? true : e.type === "snapshot" ? showSnapshots : showOld)
      .filter((e) => !q || e.id.toLowerCase().includes(q))
      .slice(0, 120);
  }, [versions, query, showSnapshots, showOld]);

  useEffect(() => {
    if (!open) { setQuery(""); return undefined; }
    const t = window.setTimeout(() => searchRef.current?.focus(), 40);
    const onDown = (e: MouseEvent) => { if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const kindLabel = (k: string) =>
    k === "release" ? messages.play.typeRelease : k === "snapshot" ? messages.play.typeSnapshot : messages.play.typeOld;

  return (
    <div ref={rootRef} className="relative w-[178px]">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className={[
          "opal-glass-control flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-control)] px-3.5 text-[13.5px] font-medium text-[var(--text-primary)] transition-[background-color,border-color,opacity] duration-[var(--duration-fast)] hover:border-[var(--glass-border-strong)] hover:bg-[var(--glass-bg-hover)] disabled:cursor-not-allowed disabled:opacity-45",
          open ? "!border-[var(--glass-border-strong)] !bg-[var(--glass-bg-active)]" : "",
        ].join(" ")}
      >
        <span className="truncate">{value ?? messages.play.versionPlaceholder}</span>
        {loading ? (
          <CircleNotch size={13} weight="regular" className="shrink-0 animate-spin text-[var(--text-muted)]" />
        ) : (
          <CaretDown size={13} weight="regular" className={`shrink-0 text-[var(--text-muted)] transition-transform duration-[var(--duration-fast)] ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.985 }}
            transition={{ duration: 0.16, ease: EASE }}
            className="opal-glass-elevated absolute left-0 top-[calc(100%+8px)] z-40 w-[264px] overflow-hidden rounded-[var(--radius-dropdown)] p-2"
          >
            <div className="mb-2 flex h-8.5 items-center gap-2 rounded-[var(--radius-item)] border border-[var(--glass-border)] bg-[var(--control-bg)] px-2.5">
              <MagnifyingGlass size={13} weight="regular" className="shrink-0 text-[var(--text-muted)]" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={messages.play.versionSearchPlaceholder}
                className="min-w-0 flex-1 bg-transparent text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none"
              />
            </div>

            <div className="mb-1.5 flex items-center gap-1.5 border-b border-[var(--divider-color)] pb-2">
              <button
                type="button"
                onClick={() => setShowSnapshots((p) => !p)}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${showSnapshots ? "border-transparent bg-[var(--accent)] text-[var(--accent-contrast)]" : "border-[var(--glass-border)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"}`}
              >
                {messages.play.filterSnapshots}
              </button>
              <button
                type="button"
                onClick={() => setShowOld((p) => !p)}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${showOld ? "border-transparent bg-[var(--accent)] text-[var(--accent-contrast)]" : "border-[var(--glass-border)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"}`}
              >
                {messages.play.filterOld}
              </button>
            </div>

            <div role="listbox" className="opal-scroll flex max-h-52 flex-col gap-0.5 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="px-2.5 py-4 text-center text-[12.5px] text-[var(--text-muted)]">
                  {loading ? messages.play.refreshing : messages.common.noResults}
                </div>
              ) : (
                filtered.map((entry) => {
                  const selected = entry.id === value;
                  const installed = installedSet.has(instanceKey(entry.id, activeLoader));
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => { onChange(entry.id); setOpen(false); }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-item)] px-2.5 py-1.5 text-left transition-colors ${selected ? "bg-[var(--glass-bg-active)] text-[var(--text-primary)]" : "text-[var(--text-secondary)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"}`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-[13px] font-medium tabular-nums">{entry.id}</span>
                        {entry.type !== "release" ? (
                          <span className="shrink-0 text-[10.5px] text-[var(--text-muted)]">{kindLabel(entry.type)}</span>
                        ) : null}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {installed ? <span title={messages.play.installedLabel} className="h-1.5 w-1.5 rounded-full bg-[var(--state-success)]" /> : null}
                        {selected ? <Check size={13} weight="regular" className="text-[var(--text-primary)]" /> : null}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}