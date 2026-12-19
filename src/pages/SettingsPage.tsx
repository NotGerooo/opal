import { useState, type ReactNode } from "react";
import { CheckCircle, Desktop, FolderOpen, Image, Moon, Sun, WarningCircle } from "@phosphor-icons/react";
import { Button, Dropdown, GlassSurface, Slider, Switch } from "../components/ui";
import type { PanoramaManifest } from "../components/Backdrop";
import type { Messages } from "../i18n";
import { pickFolder, pickJavaFile, type AppSettings, type BackdropMode, type JavaMode, type LanguagePreference, type ThemePreference } from "../lib/settings";

interface SettingsPageProps {
  messages: Messages;
  settings: AppSettings;
  manifest: PanoramaManifest;
  systemMemoryMb: number;
  defaultGameDir: string | null;
  saveStatus: "idle" | "saved" | "error";
  statusError: string | null;
  onUpdate: (patch: Partial<AppSettings>) => void;
}

const RES_PRESETS = [{ w: 1280, h: 720 }, { w: 1600, h: 900 }, { w: 1920, h: 1080 }] as const;

export function SettingsPage({
  messages, settings, manifest, systemMemoryMb, defaultGameDir, saveStatus, statusError, onUpdate,
}: SettingsPageProps) {
  const [pickerError, setPickerError] = useState<string | null>(null);
  const maxRamMb = Math.max(2048, Math.floor(systemMemoryMb / 512) * 512);
  const clampedRam = Math.min(maxRamMb, Math.max(1024, settings.ramMb));

  const themeOpts: { value: ThemePreference; label: string; icon: ReactNode }[] = [
    { value: "system", label: messages.themes.system, icon: <Desktop size={14} weight="regular" /> },
    { value: "dark", label: messages.themes.dark, icon: <Moon size={14} weight="regular" /> },
    { value: "light", label: messages.themes.light, icon: <Sun size={14} weight="regular" /> },
  ];
  const backdropOpts: { value: BackdropMode; label: string }[] = [
    { value: "panorama", label: messages.backdrops.panorama },
    { value: "solid", label: messages.backdrops.solid },
  ];
  const javaOpts: { value: JavaMode; label: string }[] = [
    { value: "auto", label: messages.settings.javaAuto },
    { value: "manual", label: messages.settings.javaManual },
  ];
  const langOpts = [
    { value: "auto" as LanguagePreference, label: messages.languages.auto },
    { value: "es" as LanguagePreference, label: messages.languages.es },
    { value: "en" as LanguagePreference, label: messages.languages.en },
  ];
  const panoramaOpts = [
    { value: "__auto__", label: messages.settings.panoramaAuto },
    ...manifest.panoramas.map((e) => ({
      value: e.id, label: messages.panoramas[e.labelKey],
      description: e.theme === "dark" ? messages.themes.dark : messages.themes.light,
    })),
  ];

  async function handlePickDir() {
    setPickerError(null);
    try {
      const sel = await pickFolder(settings.gameDir ?? defaultGameDir, messages.settings.gameDirPickTitle);
      if (sel) onUpdate({ gameDir: sel });
    } catch { setPickerError(messages.settings.pickerError); }
  }

  async function handlePickJava() {
    setPickerError(null);
    try {
      const sel = await pickJavaFile(messages.settings.javaPickTitle);
      if (sel) onUpdate({ javaPath: sel, javaMode: "manual" });
    } catch { setPickerError(messages.settings.pickerError); }
  }

  return (
    <div className="opal-scroll flex h-full w-full justify-center overflow-y-auto px-8 pb-10 pt-14">
      <div className="flex w-full max-w-[660px] flex-col gap-7 pb-8">
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">{messages.settings.eyebrow}</span>
            <h1 className="font-display text-[26px] leading-[1.15] font-medium tracking-[-0.02em] text-[var(--text-primary)]">{messages.settings.title}</h1>
            <p className="text-[13.5px] text-[var(--text-secondary)]">{messages.settings.description}</p>
          </div>
          {saveStatus === "saved" ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-[var(--state-success)]"><CheckCircle size={14} weight="regular" />{messages.settings.saved}</span>
          ) : saveStatus === "error" || pickerError ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-[var(--state-error)]" title={pickerError ?? statusError ?? undefined}>
              <WarningCircle size={14} weight="regular" />{pickerError ?? messages.settings.saveError}
            </span>
          ) : null}
        </div>

        <section className="flex flex-col gap-2.5">
          <h2 className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">{messages.settings.sections.game}</h2>
          <GlassSurface className="flex flex-col divide-y divide-[var(--divider-color)]">
            <div className="px-5 py-4">
              <Slider value={clampedRam} min={1024} max={maxRamMb} step={512} label={messages.settings.ramLabel} hint={messages.settings.ramHint} formatValue={(v) => `${(v / 1024).toFixed(v % 1024 === 0 ? 0 : 1)} GB`} onChange={(ramMb) => onUpdate({ ramMb })} />
            </div>

            <div className="flex flex-col gap-3 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[13.5px] font-medium text-[var(--text-primary)]">{messages.settings.javaLabel}</span>
                  <span className="text-[12px] text-[var(--text-muted)]">{messages.settings.javaHint}</span>
                </div>
                <div className="opal-glass-control flex items-center gap-1 rounded-full p-1">
                  {javaOpts.map((o) => (
                    <button key={o.value} type="button" onClick={() => onUpdate({ javaMode: o.value })} className={`h-7.5 cursor-pointer rounded-full px-3 text-[12.5px] font-medium transition-colors ${settings.javaMode === o.value ? "opal-primary-rim bg-[var(--accent)] text-[var(--accent-contrast)]" : "text-[var(--text-secondary)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"}`}>{o.label}</button>
                  ))}
                </div>
              </div>
              {settings.javaMode === "manual" ? (
                <div className="flex items-center gap-2">
                  <input type="text" readOnly value={settings.javaPath ?? ""} placeholder={messages.settings.javaPlaceholder} className="h-9 min-w-0 flex-1 truncate rounded-[var(--radius-control)] border border-[var(--glass-border)] bg-[var(--control-bg)] px-3 text-[12.5px] text-[var(--text-secondary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none" />
                  <Button variant="secondary" size="sm" leftIcon={<FolderOpen size={14} weight="regular" />} onClick={() => void handlePickJava()}>{messages.common.change}</Button>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-2.5 px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13.5px] font-medium text-[var(--text-primary)]">{messages.settings.gameDirLabel}</span>
                <span className="text-[12px] text-[var(--text-muted)]">{messages.settings.gameDirHint}</span>
              </div>
              <div className="flex items-center gap-2">
                <input type="text" readOnly value={settings.gameDir ?? defaultGameDir ?? ""} className="h-9 min-w-0 flex-1 truncate rounded-[var(--radius-control)] border border-[var(--glass-border)] bg-[var(--control-bg)] px-3 text-[12.5px] text-[var(--text-secondary)] focus-visible:outline-none" />
                <Button variant="secondary" size="sm" leftIcon={<FolderOpen size={14} weight="regular" />} onClick={() => void handlePickDir()}>{messages.common.change}</Button>
                {settings.gameDir ? <Button variant="ghost" size="sm" onClick={() => onUpdate({ gameDir: null })}>{messages.common.reset}</Button> : null}
              </div>
            </div>
          </GlassSurface>
        </section>

        <section className="flex flex-col gap-2.5">
          <h2 className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">{messages.settings.sections.display}</h2>
          <GlassSurface className="flex flex-col divide-y divide-[var(--divider-color)]">
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13.5px] font-medium text-[var(--text-primary)]">{messages.settings.resolutionLabel}</span>
                <span className="text-[12px] text-[var(--text-muted)]">{messages.settings.resolutionHint}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input type="number" min={640} max={7680} key={`w-${settings.resolutionWidth}`} defaultValue={settings.resolutionWidth} aria-label={messages.settings.widthPlaceholder} onBlur={(e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 640 && n <= 7680) onUpdate({ resolutionWidth: Math.round(n) }); }} className="h-8.5 w-20 rounded-[var(--radius-item)] border border-[var(--glass-border)] bg-[var(--control-bg)] px-2 text-center text-[12.5px] tabular-nums focus-visible:outline-none" />
                <span className="text-[12px] text-[var(--text-muted)]">×</span>
                <input type="number" min={480} max={4320} key={`h-${settings.resolutionHeight}`} defaultValue={settings.resolutionHeight} aria-label={messages.settings.heightPlaceholder} onBlur={(e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 480 && n <= 4320) onUpdate({ resolutionHeight: Math.round(n) }); }} className="h-8.5 w-20 rounded-[var(--radius-item)] border border-[var(--glass-border)] bg-[var(--control-bg)] px-2 text-center text-[12.5px] tabular-nums focus-visible:outline-none" />
                {RES_PRESETS.map((p) => {
                  const active = settings.resolutionWidth === p.w && settings.resolutionHeight === p.h;
                  return (
                    <button key={p.h} type="button" onClick={() => onUpdate({ resolutionWidth: p.w, resolutionHeight: p.h })} className={`h-7 cursor-pointer rounded-full border px-2 text-[11px] font-medium tabular-nums transition-colors ${active ? "border-transparent bg-[var(--accent)] text-[var(--accent-contrast)]" : "border-[var(--glass-border)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"}`}>{p.h}p</button>
                  );
                })}
              </div>
            </div>
            <div className="px-5 py-4"><Switch checked={settings.fullscreen} onChange={(fullscreen) => onUpdate({ fullscreen })} label={messages.settings.fullscreenLabel} description={messages.settings.fullscreenHint} /></div>
            <div className="px-5 py-4"><Switch checked={settings.closeOnLaunch} onChange={(closeOnLaunch) => onUpdate({ closeOnLaunch })} label={messages.settings.closeOnLaunchLabel} description={messages.settings.closeOnLaunchHint} /></div>
          </GlassSurface>
        </section>

        <section className="flex flex-col gap-2.5">
          <h2 className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">{messages.settings.sections.appearance}</h2>
          <GlassSurface className="flex flex-col divide-y divide-[var(--divider-color)]">
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13.5px] font-medium text-[var(--text-primary)]">{messages.settings.themeLabel}</span>
                <span className="text-[12px] text-[var(--text-muted)]">{messages.settings.themeHint}</span>
              </div>
              <div className="opal-glass-control flex items-center gap-1 rounded-full p-1">
                {themeOpts.map((o) => (
                  <button key={o.value} type="button" onClick={() => onUpdate({ theme: o.value })} className={`inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium transition-colors ${settings.theme === o.value ? "opal-primary-rim bg-[var(--accent)] text-[var(--accent-contrast)]" : "text-[var(--text-secondary)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"}`}>{o.icon}<span>{o.label}</span></button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13.5px] font-medium text-[var(--text-primary)]">{messages.settings.languageLabel}</span>
                <span className="text-[12px] text-[var(--text-muted)]">{messages.settings.languageHint}</span>
              </div>
              <div className="w-44"><Dropdown value={settings.language} options={langOpts} onChange={(language) => onUpdate({ language })} placeholder={messages.languages.auto} /></div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13.5px] font-medium text-[var(--text-primary)]">{messages.settings.backdropLabel}</span>
                <span className="text-[12px] text-[var(--text-muted)]">{messages.settings.backdropHint}</span>
              </div>
              <div className="opal-glass-control flex items-center gap-1 rounded-full p-1">
                {backdropOpts.map((o) => (
                  <button key={o.value} type="button" onClick={() => onUpdate({ backdrop: o.value })} className={`inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium transition-colors ${settings.backdrop === o.value ? "opal-primary-rim bg-[var(--accent)] text-[var(--accent-contrast)]" : "text-[var(--text-secondary)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"}`}>{o.value === "panorama" ? <Image size={14} weight="regular" /> : null}<span>{o.label}</span></button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13.5px] font-medium text-[var(--text-primary)]">{messages.settings.panoramaLabel}</span>
                <span className="text-[12px] text-[var(--text-muted)]">{messages.settings.panoramaHint}</span>
              </div>
              <div className="w-52"><Dropdown value={settings.panoramaId ?? "__auto__"} options={panoramaOpts} disabled={settings.backdrop === "solid"} onChange={(v) => onUpdate({ panoramaId: v === "__auto__" ? null : v })} placeholder={messages.settings.panoramaAuto} /></div>
            </div>
            <div className="px-5 py-4"><Switch checked={settings.panoramaRotation} disabled={settings.backdrop === "solid" || settings.panoramaId !== null} onChange={(panoramaRotation) => onUpdate({ panoramaRotation })} label={messages.settings.rotationLabel} description={messages.settings.rotationHint} /></div>
            <div className="px-5 py-4"><Slider value={settings.glassBlur} min={8} max={36} step={1} label={messages.settings.blurLabel} hint={messages.settings.blurHint} formatValue={(v) => `${v} px`} onChange={(glassBlur) => onUpdate({ glassBlur })} /></div>
          </GlassSurface>
        </section>
      </div>
    </div>
  );
}