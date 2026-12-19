import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CaretDown, Check, Plus } from "@phosphor-icons/react";
import { SkinHeadCanvas } from "./SkinHeadCanvas";
import {
  getAccountAvatarSrc,
  getActiveAccount,
  type Account,
  type AccountsStore,
} from "../lib/accounts";
import type { Messages } from "../i18n";

const EASE_OUT_QUART = [0.22, 1, 0.36, 1] as const;

interface AccountSwitcherProps {
  store: AccountsStore;
  skinCache: Record<string, string>;
  messages: Messages;
  onSelectAccount: (accountId: string) => void;
  onCreateAccount: () => void;
}

/** Selector de cuenta superior derecho con cabeza de skin, lista y creación. */
export function AccountSwitcher({
  store,
  skinCache,
  messages,
  onSelectAccount,
  onCreateAccount,
}: AccountSwitcherProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const active = getActiveAccount(store);

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!active) return null;

  function handleSelect(account: Account) {
    setOpen(false);
    if (account.id !== active?.id) {
      onSelectAccount(account.id);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={messages.accounts.switchLabel}
        className="opal-glass-control flex h-9 cursor-pointer items-center gap-2.5 rounded-full pl-1.5 pr-3 text-[13px] font-medium text-[var(--text-primary)] transition-[background-color,border-color,transform] duration-[var(--duration-fast)] ease-[var(--ease-out-quart)] hover:border-[var(--glass-border-strong)] hover:bg-[var(--glass-bg-hover)] active:scale-[0.98]"
      >
        <SkinHeadCanvas
          src={getAccountAvatarSrc(active, skinCache)}
          size={24}
          alt={active.username}
          className="rounded-full"
        />
        <span className="max-w-[120px] truncate">{active.username}</span>
        <CaretDown
          size={12}
          weight="regular"
          className={`shrink-0 text-[var(--text-muted)] transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out-quart)] ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.985 }}
            transition={{ duration: 0.16, ease: EASE_OUT_QUART }}
            className="opal-glass-elevated absolute right-0 top-[calc(100%+8px)] z-50 w-60 overflow-hidden rounded-[var(--radius-dropdown)] p-1.5"
          >
            <div className="opal-scroll flex max-h-60 flex-col gap-0.5 overflow-y-auto">
              {store.accounts.map((account) => {
                const isSelected = account.id === active.id;
                return (
                  <button
                    key={account.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelect(account)}
                    className={[
                      "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-[var(--radius-item)] px-2.5 py-2 text-left transition-colors duration-[var(--duration-instant)]",
                      isSelected
                        ? "bg-[var(--glass-bg-active)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]",
                    ].join(" ")}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <SkinHeadCanvas
                        src={getAccountAvatarSrc(account, skinCache)}
                        size={26}
                        alt={account.username}
                      />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[13px] font-medium">
                          {account.username}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {account.accountType === "microsoft"
                            ? messages.accounts.microsoft
                            : messages.accounts.offline}
                        </span>
                      </span>
                    </span>

                    {isSelected ? (
                      <Check
                        size={14}
                        weight="regular"
                        className="shrink-0 text-[var(--text-primary)]"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="my-1.5 h-px bg-[var(--divider-color)]" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onCreateAccount();
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-[var(--radius-item)] px-2.5 py-2 text-left text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-[var(--duration-instant)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
            >
              <Plus size={14} weight="regular" />
              <span>{messages.accounts.createNew}</span>
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}