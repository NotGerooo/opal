import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { Titlebar } from "./components/Titlebar";
import { Sidebar, type AppRoute } from "./components/Sidebar";
import {
  Backdrop,
  FALLBACK_MANIFEST,
  type PanoramaManifest,
} from "./components/Backdrop";
import { LiquidGlassDefs } from "./components/LiquidGlassDefs";
import { SplashScreen } from "./components/SplashScreen";
import { PlayPlaceholder } from "./pages/PlayPlaceholder";
import { AccountPlaceholder } from "./pages/AccountPlaceholder";
import { SettingsPlaceholder } from "./pages/SettingsPlaceholder";
import { getMessages, resolveLocale } from "./i18n";
import {
  DEFAULT_SETTINGS,
  getAppDataDir,
  getSystemLocale,
  loadSettings,
  resolveTheme,
  saveSettings,
  type AppSettings,
} from "./lib/settings";

const EASE_OUT_QUART = [0.22, 1, 0.36, 1] as const;

const DevShowcase = import.meta.env.DEV
  ? lazy(() =>
      import("./pages/DevShowcase").then((mod) => ({
        default: mod.DevShowcase,
      })),
    )
  : null;

function supportsSvgBackdropFilter(): boolean {
  if (typeof CSS === "undefined" || typeof CSS.supports !== "function") {
    return false;
  }
  return CSS.supports("backdrop-filter", "url(#opal-lens-surface)");
}

export function App() {
  const [booting, setBooting] = useState(true);
  const [activeRoute, setActiveRoute] = useState<AppRoute>("play");
  const [isMaximized, setIsMaximized] = useState(false);
  const [refractionEnabled, setRefractionEnabled] = useState<boolean>(() =>
    supportsSvgBackdropFilter(),
  );
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [osLocale, setOsLocale] = useState<string | null>(null);
  const [dataDir, setDataDir] = useState<string | null>(null);
  const [manifest, setManifest] = useState<PanoramaManifest>(FALLBACK_MANIFEST);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [statusError, setStatusError] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : true,
  );

  const resolvedTheme = resolveTheme(settings.theme, systemPrefersDark);
  const resolvedLocale = useMemo(
    () => resolveLocale(settings.language, osLocale),
    [settings.language, osLocale],
  );
  const messages = useMemo(() => getMessages(resolvedLocale), [resolvedLocale]);

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.dataset.refraction = refractionEnabled ? "on" : "off";
  }, [refractionEnabled]);

  useEffect(() => {
    document.documentElement.lang = resolvedLocale;
  }, [resolvedLocale]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
    };
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  useEffect(() => {
    let active = true;
    const startedAt = performance.now();
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const minSplashMs = reduceMotion ? 0 : 520;

    Promise.all([
      loadSettings(),
      getSystemLocale(),
      getAppDataDir(),
      fetch("/panoramas/manifest.json")
        .then((res) =>
          res.ok ? (res.json() as Promise<PanoramaManifest>) : null,
        )
        .catch(() => null),
    ]).then(([loaded, locale, dir, remoteManifest]) => {
      if (!active) return;

      setSettings(loaded.settings);
      if (loaded.error) {
        setStatusError(loaded.error);
        setSaveStatus("error");
      }
      if (locale) setOsLocale(locale);
      if (dir) setDataDir(dir);
      if (remoteManifest?.panoramas?.length) {
        setManifest(remoteManifest);
      }

      const elapsed = performance.now() - startedAt;
      const wait = Math.max(0, minSplashMs - elapsed);
      window.setTimeout(() => {
        if (active) setBooting(false);
      }, wait);
    });

    return () => {
      active = false;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettings(next).then((result) => {
        if (result.error) {
          setSaveStatus("error");
          setStatusError(result.error);
        } else {
          setSaveStatus("saved");
          setStatusError(null);
          if (saveTimerRef.current !== null) {
            window.clearTimeout(saveTimerRef.current);
          }
          saveTimerRef.current = window.setTimeout(() => {
            setSaveStatus("idle");
          }, 1800);
        }
      });
      return next;
    });
  }, []);

  const handleToggleShowcaseTheme = useCallback(() => {
    handleUpdateSettings({
      theme: resolvedTheme === "dark" ? "light" : "dark",
    });
  }, [handleUpdateSettings, resolvedTheme]);

  const handleToggleRefraction = useCallback(() => {
    setRefractionEnabled((prev) => !prev);
  }, []);

  const shellStyle: CSSProperties = {
    borderRadius: isMaximized ? "0px" : "var(--radius-window)",
    "--glass-blur": `${settings.glassBlur}px`,
  } as CSSProperties;

  return (
    <div
      style={shellStyle}
      className="relative flex h-full w-full flex-col overflow-hidden border border-[var(--window-border)] bg-[var(--bg-solid)] transition-[border-radius,background-color] duration-[var(--duration-normal)] ease-[var(--ease-out-quart)]"
    >
      <LiquidGlassDefs />

      <Backdrop
        mode={settings.backdrop}
        theme={resolvedTheme}
        manifest={manifest}
        selectedId={settings.panoramaId}
        rotationEnabled={settings.panoramaRotation}
      />

      <Titlebar
        messages={messages}
        isMaximized={isMaximized}
        onMaximizedChange={setIsMaximized}
      />

      <div className="relative z-10 flex min-h-0 flex-1">
        <Sidebar
          activeRoute={activeRoute}
          onNavigate={setActiveRoute}
          messages={messages}
        />

        <main className="relative min-w-0 flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRoute}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_OUT_QUART }}
              className="h-full w-full"
            >
              {activeRoute === "play" ? (
                <PlayPlaceholder
                  messages={messages}
                  onNavigate={setActiveRoute}
                />
              ) : activeRoute === "account" ? (
                <AccountPlaceholder messages={messages} />
              ) : activeRoute === "settings" ? (
                <SettingsPlaceholder
                  messages={messages}
                  settings={settings}
                  manifest={manifest}
                  dataDir={dataDir}
                  saveStatus={saveStatus}
                  statusError={statusError}
                  onUpdate={handleUpdateSettings}
                />
              ) : activeRoute === "showcase" && DevShowcase ? (
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center text-[13px] text-[var(--text-muted)]">
                      {messages.common.loading}
                    </div>
                  }
                >
                  <DevShowcase
                    messages={messages}
                    resolvedTheme={resolvedTheme}
                    refractionEnabled={refractionEnabled}
                    onToggleTheme={handleToggleShowcaseTheme}
                    onToggleRefraction={handleToggleRefraction}
                  />
                </Suspense>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Portal confinado al marco redondeado para modales */}
      <div id="opal-modal-root" className="pointer-events-none absolute inset-0 z-40 [&>*]:pointer-events-auto" />

      <AnimatePresence>
        {booting ? (
          <SplashScreen
            label={messages.splash.loading}
            appName={messages.appName}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export default App;