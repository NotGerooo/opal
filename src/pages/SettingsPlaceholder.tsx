import {
  CheckCircle,
  Desktop,
  FolderSimple,
  Image,
  Moon,
  Sun,
  WarningCircle,
} from "@phosphor-icons/react";
import { Dropdown, GlassSurface, Slider, Switch } from "../components/ui";
import type { PanoramaManifest } from "../components/Backdrop";
import type { Messages } from "../i18n";
import type {
  AppSettings,
  BackdropMode,
  LanguagePreference,
  ThemePreference,
} from "../lib/settings";

interface SettingsPlaceholderProps {
  messages: Messages;
  settings: AppSettings;
  manifest: PanoramaManifest;
  dataDir: string | null;
  saveStatus: "idle" | "saved" | "error";
  statusError: string | null;
  onUpdate: (patch: Partial<AppSettings>) => void;
}

/** Preferencias de apariencia conectadas a persistencia local en Rust. */
export function SettingsPlaceholder({
  messages,
  settings,
  manifest,
  dataDir,
  saveStatus,
  statusError,
  onUpdate,
}: SettingsPlaceholderProps) {
  const themeOptions: { value: ThemePreference; label: string; icon: React.ReactNode }[] = [
    { value: "system", label: messages.themes.system, icon: <Desktop size={14} weight="regular" /> },
    { value: "dark", label: messages.themes.dark, icon: <Moon size={14} weight="regular" /> },
    { value: "light", label: messages.themes.light, icon: <Sun size={14} weight="regular" /> },
  ];

  const backdropOptions: { value: BackdropMode; label: string }[] = [
    { value: "panorama", label: messages.backdrops.panorama },
    { value: "solid", label: messages.backdrops.solid },
  ];

  const languageOptions = [
    { value: "auto" as LanguagePreference, label: messages.languages.auto },
    { value: "es" as LanguagePreference, label: messages.languages.es },
    { value: "en" as LanguagePreference, label: messages.languages.en },
  ];

  const panoramaOptions = [
    { value: "__auto__", label: messages.settings.panoramaAuto },
    ...manifest.panoramas.map((entry) => ({
      value: entry.id,
      label: messages.panoramas[entry.labelKey],
      description:
        entry.theme === "dark" ? messages.themes.dark : messages.themes.light,
    })),
  ];

  return (
    <div className="opal-scroll flex h-full w-full justify-center overflow-y-auto px-8 py-8">
      <div className="flex w-full max-w-[640px] flex-col gap-6 pb-8">
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
              {messages.settings.eyebrow}
            </span>
            <h1 className="font-display text-[26px] leading-[1.15] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
              {messages.settings.title}
            </h1>
            <p className="text-[13.5px] text-[var(--text-secondary)]">
              {messages.settings.description}
            </p>
          </div>

          {saveStatus === "saved" ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-[var(--state-success)]">
              <CheckCircle size={14} weight="regular" />
              {messages.settings.saved}
            </span>
          ) : saveStatus === "error" ? (
            <span
              className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-[var(--state-error)]"
              title={statusError ?? undefined}
            >
              <WarningCircle size={14} weight="regular" />
              {messages.settings.saveError}
            </span>
          ) : null}
        </div>

        <GlassSurface className="flex flex-col divide-y divide-[var(--divider-color)]">
          {/* Tema */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-[13.5px] font-medium text-[var(--text-primary)]">
                {messages.settings.themeLabel}
              </span>
              <span className="text-[12px] text-[var(--text-muted)]">
                {messages.settings.themeHint}
              </span>
            </div>

            <div className="flex items-center gap-1 rounded-[var(--radius-control)] border border-[var(--glass-border)] bg-[var(--control-bg)] p-1">
              {themeOptions.map((opt) => {
                const active = settings.theme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ theme: opt.value })}
                    className={[
                      "inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-[var(--radius-item)] px-2.5 text-[12.5px] font-medium transition-colors duration-[var(--duration-fast)]",
                      active
                        ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]",
                    ].join(" ")}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Idioma */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-[13.5px] font-medium text-[var(--text-primary)]">
                {messages.settings.languageLabel}
              </span>
              <span className="text-[12px] text-[var(--text-muted)]">
                {messages.settings.languageHint}
              </span>
            </div>

            <div className="w-44">
              <Dropdown
                value={settings.language}
                options={languageOptions}
                onChange={(language) => onUpdate({ language })}
                placeholder={messages.languages.auto}
              />
            </div>
          </div>

          {/* Fondo */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-[13.5px] font-medium text-[var(--text-primary)]">
                {messages.settings.backdropLabel}
              </span>
              <span className="text-[12px] text-[var(--text-muted)]">
                {messages.settings.backdropHint}
              </span>
            </div>

            <div className="flex items-center gap-1 rounded-[var(--radius-control)] border border-[var(--glass-border)] bg-[var(--control-bg)] p-1">
              {backdropOptions.map((opt) => {
                const active = settings.backdrop === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ backdrop: opt.value })}
                    className={[
                      "inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-[var(--radius-item)] px-3 text-[12.5px] font-medium transition-colors duration-[var(--duration-fast)]",
                      active
                        ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]",
                    ].join(" ")}
                  >
                    {opt.value === "panorama" ? (
                      <Image size={14} weight="regular" />
                    ) : null}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Escena */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-[13.5px] font-medium text-[var(--text-primary)]">
                {messages.settings.panoramaLabel}
              </span>
              <span className="text-[12px] text-[var(--text-muted)]">
                {messages.settings.panoramaHint}
              </span>
            </div>

            <div className="w-52">
              <Dropdown
                value={settings.panoramaId ?? "__auto__"}
                options={panoramaOptions}
                disabled={settings.backdrop === "solid"}
                onChange={(val) =>
                  onUpdate({ panoramaId: val === "__auto__" ? null : val })
                }
                placeholder={messages.settings.panoramaAuto}
              />
            </div>
          </div>

          {/* Rotación */}
          <div className="px-5 py-4">
            <Switch
              checked={settings.panoramaRotation}
              disabled={
                settings.backdrop === "solid" || settings.panoramaId !== null
              }
              onChange={(panoramaRotation) => onUpdate({ panoramaRotation })}
              label={messages.settings.rotationLabel}
              description={messages.settings.rotationHint}
            />
          </div>

          {/* Desenfoque */}
          <div className="px-5 py-4">
            <Slider
              value={settings.glassBlur}
              min={8}
              max={36}
              step={1}
              label={messages.settings.blurLabel}
              hint={messages.settings.blurHint}
              formatValue={(val) => `${val} px`}
              onChange={(glassBlur) => onUpdate({ glassBlur })}
            />
          </div>
        </GlassSurface>

        {dataDir ? (
          <GlassSurface variant="subtle" className="flex items-center gap-3 px-4 py-3">
            <FolderSimple
              size={16}
              weight="regular"
              className="shrink-0 text-[var(--text-muted)]"
            />
            <div className="flex min-w-0 flex-col">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                {messages.settings.dataPathLabel}
              </span>
              <span className="truncate text-[12.5px] text-[var(--text-secondary)]">
                {dataDir}
              </span>
            </div>
          </GlassSurface>
        ) : null}

        <p className="text-[11.5px] text-[var(--text-muted)]">
          {messages.legal.disclaimer}
        </p>
      </div>
    </div>
  );
}