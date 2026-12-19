import { motion } from "motion/react";
import { Image, Moon, Square, Sun } from "@phosphor-icons/react";
import type { Messages } from "../i18n";

export type ThemeMode = "dark" | "light";
export type BackdropMode = "panorama" | "solid";

export interface PlatformWindowInfo {
  os: string;
  glassMode: string;
}

interface GlassTestCardProps {
  messages: Messages;
  theme: ThemeMode;
  backdrop: BackdropMode;
  blurPx: number;
  platformInfo: PlatformWindowInfo | null;
  onThemeChange: (theme: ThemeMode) => void;
  onBackdropChange: (backdrop: BackdropMode) => void;
  onBlurChange: (blur: number) => void;
}

function segmentButtonClass(active: boolean): string {
  return active
    ? "flex items-center gap-1.5 rounded-[8px] bg-[var(--control-fill)] px-3 py-1.5 text-[12px] font-medium text-[var(--control-fill-text)] transition-colors duration-[180ms]"
    : "flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors duration-[180ms] hover:text-[var(--text-primary)]";
}

/** Tarjeta de demostración de la superficie Liquid Glass para la Fase 0. */
export function GlassTestCard({
  messages,
  theme,
  backdrop,
  blurPx,
  platformInfo,
  onThemeChange,
  onBackdropChange,
  onBlurChange,
}: GlassTestCardProps) {
  const runtimeSuffix =
    platformInfo?.glassMode === "css-backdrop-filter"
      ? platformInfo.os
      : messages.phase0.platformFallback;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="opal-glass w-full max-w-[460px] rounded-[var(--radius-panel)] p-7"
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--text-muted)]">
        {messages.phase0.eyebrow}
      </p>

      <h1 className="font-display mt-2.5 text-[30px] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--text-primary)]">
        {messages.phase0.title}
      </h1>

      <p className="mt-3 text-[14px] leading-[1.55] text-[var(--text-secondary)]">
        {messages.phase0.description}
      </p>

      <div className="mt-6 space-y-4 border-t border-[var(--glass-border)] pt-5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[13px] text-[var(--text-secondary)]">
            {messages.phase0.themeLabel}
          </span>
          <div className="inline-flex rounded-[var(--radius-control)] border border-[var(--glass-border)] bg-[var(--glass-bg-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => onThemeChange("dark")}
              className={segmentButtonClass(theme === "dark")}
            >
              <Moon size={13} weight="regular" />
              {messages.phase0.themeDark}
            </button>
            <button
              type="button"
              onClick={() => onThemeChange("light")}
              className={segmentButtonClass(theme === "light")}
            >
              <Sun size={13} weight="regular" />
              {messages.phase0.themeLight}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-[13px] text-[var(--text-secondary)]">
            {messages.phase0.backdropLabel}
          </span>
          <div className="inline-flex rounded-[var(--radius-control)] border border-[var(--glass-border)] bg-[var(--glass-bg-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => onBackdropChange("panorama")}
              className={segmentButtonClass(backdrop === "panorama")}
            >
              <Image size={13} weight="regular" />
              {messages.phase0.backdropPanorama}
            </button>
            <button
              type="button"
              onClick={() => onBackdropChange("solid")}
              className={segmentButtonClass(backdrop === "solid")}
            >
              <Square size={12} weight="regular" />
              {messages.phase0.backdropSolid}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-[13px]">
            <label
              htmlFor="opal-blur-range"
              className="text-[var(--text-secondary)]"
            >
              {messages.phase0.blurLabel}
            </label>
            <span className="tabular-nums text-[var(--text-primary)]">
              {blurPx} px
            </span>
          </div>
          <input
            id="opal-blur-range"
            type="range"
            min={6}
            max={36}
            step={2}
            value={blurPx}
            onChange={(e) => onBlurChange(Number(e.currentTarget.value))}
            className="opal-slider"
          />
        </div>

        <div className="flex items-center justify-between pt-1 text-[12px] text-[var(--text-muted)]">
          <span>{messages.phase0.runtimeLabel}</span>
          <span>
            {messages.phase0.runtimeCss} · {runtimeSuffix}
          </span>
        </div>
      </div>
    </motion.section>
  );
}
