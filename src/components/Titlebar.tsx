import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { CornersIn, Minus, Square, X } from "@phosphor-icons/react";
import { OpalMark } from "./OpalMark";
import type { Messages } from "../i18n";

interface TitlebarProps {
  messages: Messages;
  isMaximized: boolean;
  onMaximizedChange: (maximized: boolean) => void;
}

/** Barra de título propia con zona de arrastre y controles nativos de ventana. */
export function Titlebar({
  messages,
  isMaximized,
  onMaximizedChange,
}: TitlebarProps) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const win = getCurrentWindow();
    let active = true;
    let unlisten: (() => void) | undefined;

    win
      .isMaximized()
      .then((value) => {
        if (active) onMaximizedChange(value);
      })
      .catch(() => {
        // Entorno de navegador fuera de Tauri
      });

    win
      .onResized(() => {
        win
          .isMaximized()
          .then((value) => {
            if (active) onMaximizedChange(value);
          })
          .catch(() => {});
      })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(() => {});

    return () => {
      active = false;
      unlisten?.();
    };
  }, [onMaximizedChange]);

  async function handleMinimize() {
    if (busy) return;
    setBusy(true);
    try {
      await getCurrentWindow().minimize();
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleMaximize() {
    if (busy) return;
    setBusy(true);
    try {
      const win = getCurrentWindow();
      await win.toggleMaximize();
      onMaximizedChange(await win.isMaximized());
    } finally {
      setBusy(false);
    }
  }

  async function handleClose() {
    if (busy) return;
    setBusy(true);
    try {
      await getCurrentWindow().close();
    } finally {
      setBusy(false);
    }
  }

  const controlClass =
    "flex h-7 w-9 items-center justify-center rounded-[8px] text-[var(--text-secondary)] transition-colors duration-[180ms] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)] active:bg-[var(--glass-bg-active)] disabled:opacity-40";

  return (
    <header
      className="relative z-20 flex h-[var(--titlebar-height)] shrink-0 items-center justify-between px-3"
      onDoubleClick={handleToggleMaximize}
    >
      <div
        data-tauri-drag-region
        className="flex flex-1 items-center gap-2 py-2 pr-4"
      >
        <OpalMark className="h-[15px] w-[15px] text-[var(--text-primary)] pointer-events-none" />
        <span className="font-display text-[13px] font-medium tracking-[-0.01em] text-[var(--text-primary)] pointer-events-none">
          {messages.appName}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={handleMinimize}
          disabled={busy}
          aria-label={messages.window.minimize}
          title={messages.window.minimize}
          className={controlClass}
        >
          <Minus size={14} weight="regular" />
        </button>

        <button
          type="button"
          onClick={handleToggleMaximize}
          disabled={busy}
          aria-label={
            isMaximized ? messages.window.restore : messages.window.maximize
          }
          title={
            isMaximized ? messages.window.restore : messages.window.maximize
          }
          className={controlClass}
        >
          {isMaximized ? (
            <CornersIn size={13} weight="regular" />
          ) : (
            <Square size={11} weight="regular" />
          )}
        </button>

        <button
          type="button"
          onClick={handleClose}
          disabled={busy}
          aria-label={messages.window.close}
          title={messages.window.close}
          className="flex h-7 w-9 items-center justify-center rounded-[8px] text-[var(--text-secondary)] transition-colors duration-[180ms] hover:bg-[var(--control-hover-close)] hover:text-white active:opacity-85 disabled:opacity-40"
        >
          <X size={14} weight="regular" />
        </button>
      </div>
    </header>
  );
}
