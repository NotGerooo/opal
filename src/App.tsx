import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Titlebar } from "./components/Titlebar";
import { Sidebar, type AppRoute } from "./components/Sidebar";
import { Backdrop, FALLBACK_MANIFEST, type PanoramaManifest } from "./components/Backdrop";
import { SplashScreen } from "./components/SplashScreen";
import { WelcomeFlow } from "./components/WelcomeFlow";
import { AccountSwitcher } from "./components/AccountSwitcher";
import { CreateAccountModal } from "./components/CreateAccountModal";
import { PlayPage } from "./pages/PlayPage";
import { AccountPage } from "./pages/AccountPage";
import { SettingsPage } from "./pages/SettingsPage";
import { getMessages, resolveLocale } from "./i18n";
import { EMPTY_ACCOUNTS_STORE, getAccountSkinDataUrl, getAccounts, getActiveAccount, setActiveAccount, type AccountsStore } from "./lib/accounts";
import { DEFAULT_SETTINGS, getAppVersion, getDefaultGameDir, getSystemLocale, getSystemMemoryMb, loadSettings, resolveTheme, saveSettings, type AppSettings } from "./lib/settings";
import { instanceKey, listInstalledVanillaVersions } from "./lib/versions";
import type { LoaderId } from "./lib/loaders";

const EASE = [0.22, 1, 0.36, 1] as const;
const DevShowcase = import.meta.env.DEV ? lazy(() => import("./pages/DevShowcase").then((m) => ({ default: m.DevShowcase }))) : null;

export function App() {
  const [booting, setBooting] = useState(true);
  const [activeRoute, setActiveRoute] = useState<AppRoute>("play");
  const [isMaximized, setIsMaximized] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [accountsStore, setAccountsStore] = useState<AccountsStore>(EMPTY_ACCOUNTS_STORE);
  const [skinCache, setSkinCache] = useState<Record<string, string>>({});
  const [installedKeys, setInstalledKeys] = useState<string[]>([]);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [osLocale, setOsLocale] = useState<string | null>(null);
  const [appVersion, setAppVersion] = useState("0.1.0");
  const [systemMemoryMb, setSystemMemoryMb] = useState(8192);
  const [defaultGameDir, setDefaultGameDir] = useState<string | null>(null);
  const [manifest, setManifest] = useState<PanoramaManifest>(FALLBACK_MANIFEST);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [statusError, setStatusError] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const [sysDark, setSysDark] = useState(() => typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: dark)").matches : true);

  const resolvedTheme = resolveTheme(settings.theme, sysDark);
  const resolvedLocale = useMemo(() => resolveLocale(settings.language, osLocale), [settings.language, osLocale]);
  const messages = useMemo(() => getMessages(resolvedLocale), [resolvedLocale]);
  const activeAccount = useMemo(() => getActiveAccount(accountsStore), [accountsStore]);
  const needsWelcome = !booting && accountsStore.accounts.length === 0;

  useEffect(() => { document.documentElement.dataset.theme = resolvedTheme; }, [resolvedTheme]);
  useEffect(() => { document.documentElement.lang = resolvedLocale; }, [resolvedLocale]);
  useEffect(() => {
    const m = window.matchMedia("(prefers-color-scheme: dark)");
    const l = (e: MediaQueryListEvent) => setSysDark(e.matches);
    m.addEventListener("change", l);
    return () => m.removeEventListener("change", l);
  }, []);

  const refreshInstalled = useCallback(async (dirOverride?: string | null) => {
    const dir = dirOverride === undefined ? settings.gameDir : dirOverride;
    const versions = await listInstalledVanillaVersions(dir);
    setInstalledKeys(versions.map((v) => instanceKey(v, "vanilla")));
  }, [settings.gameDir]);

  useEffect(() => {
    let active = true;
    const t0 = performance.now();
    const minMs = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 480;
    Promise.all([
      loadSettings(), getAccounts(), getSystemLocale(), getAppVersion(), getSystemMemoryMb(), getDefaultGameDir(),
      fetch("/panoramas/manifest.json").then((r) => (r.ok ? (r.json() as Promise<PanoramaManifest>) : null)).catch(() => null),
    ]).then(async ([st, acc, loc, ver, ram, gdir, man]) => {
      if (!active) return;
      setSettings(st.settings);
      if (st.error) { setStatusError(st.error); setSaveStatus("error"); }
      setAccountsStore(acc);
      if (loc) setOsLocale(loc);
      setAppVersion(ver); setSystemMemoryMb(ram); setDefaultGameDir(gdir);
      if (man?.panoramas?.length) setManifest(man);
      const installed = await listInstalledVanillaVersions(st.settings.gameDir);
      if (active) setInstalledKeys(installed.map((v) => instanceKey(v, "vanilla")));
      const custom = acc.accounts.filter((a) => a.hasCustomSkin);
      if (custom.length) {
        const rows = await Promise.all(custom.map(async (a) => { const u = await getAccountSkinDataUrl(a.id); return u ? ([a.id, u] as const) : null; }));
        if (active) {
          const map: Record<string, string> = {};
          for (const r of rows) if (r) map[r[0]] = r[1];
          setSkinCache(map);
        }
      }
      window.setTimeout(() => { if (active) setBooting(false); }, Math.max(0, minMs - (performance.now() - t0)));
    });
    return () => { active = false; if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current); };
  }, []);

  useEffect(() => {
    if (!booting) void refreshInstalled();
  }, [booting, settings.gameDir, refreshInstalled]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettings(next).then((res) => {
        if (res.error) { setSaveStatus("error"); setStatusError(res.error); }
        else {
          setSaveStatus("saved"); setStatusError(null);
          if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = window.setTimeout(() => setSaveStatus("idle"), 1800);
        }
      });
      return next;
    });
  }, []);

  const handleCreated = useCallback((store: AccountsStore, id: string, skinUrl: string | null) => {
    setAccountsStore(store);
    if (skinUrl && id) setSkinCache((p) => ({ ...p, [id]: skinUrl }));
    setActiveRoute("play");
  }, []);

  const handleSelectAccount = useCallback((id: string) => {
    void setActiveAccount(id).then((u) => setAccountsStore(u));
  }, []);

  const handleSkinUpdated = useCallback((store: AccountsStore, id: string, skinUrl: string) => {
    setAccountsStore(store);
    setSkinCache((p) => ({ ...p, [id]: skinUrl }));
  }, []);

  const handleDeleted = useCallback((store: AccountsStore, deletedId: string) => {
    setAccountsStore(store);
    setSkinCache((p) => { const n = { ...p }; delete n[deletedId]; return n; });
  }, []);

  const shellStyle: CSSProperties = { borderRadius: isMaximized ? "0px" : "var(--radius-window)", "--glass-blur": `${settings.glassBlur}px` } as CSSProperties;

  return (
    <div style={shellStyle} className="relative flex h-full w-full flex-col overflow-hidden border border-[var(--window-border)] bg-[var(--bg-solid)] transition-[border-radius,background-color] duration-[var(--duration-normal)] ease-[var(--ease-out-quart)]">
      <Backdrop mode={settings.backdrop} theme={resolvedTheme} manifest={manifest} selectedId={settings.panoramaId} rotationEnabled={settings.panoramaRotation} />
      <Titlebar messages={messages} isMaximized={isMaximized} onMaximizedChange={setIsMaximized} />

      {needsWelcome ? (
        <WelcomeFlow messages={messages} onComplete={handleCreated} />
      ) : (
        <div className="relative z-10 flex min-h-0 flex-1">
          <Sidebar activeRoute={activeRoute} onNavigate={setActiveRoute} messages={messages} />
          <main className="relative min-w-0 flex-1 overflow-hidden">
            <div className="pointer-events-none absolute right-5 top-3.5 z-30">
              <div className="pointer-events-auto">
                <AccountSwitcher store={accountsStore} skinCache={skinCache} messages={messages} onSelectAccount={handleSelectAccount} onCreateAccount={() => setCreateModalOpen(true)} />
              </div>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={activeRoute} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: EASE }} className="h-full w-full">
                {activeRoute === "play" ? (
                  <PlayPage messages={messages} selectedVersion={settings.lastVersion} selectedLoader={settings.lastLoader} installedKeys={installedKeys} hasActiveAccount={Boolean(activeAccount)} onVersionChange={(v) => updateSettings({ lastVersion: v })} onLoaderChange={(l: LoaderId) => updateSettings({ lastLoader: l })} onRefreshInstalled={() => refreshInstalled()} />
                ) : activeRoute === "account" ? (
                  <AccountPage messages={messages} store={accountsStore} activeAccount={activeAccount} skinCache={skinCache} appVersion={appVersion} onSelectAccount={handleSelectAccount} onAccountUpdated={handleSkinUpdated} onAccountDeleted={handleDeleted} onCreateAccount={() => setCreateModalOpen(true)} />
                ) : activeRoute === "settings" ? (
                  <SettingsPage messages={messages} settings={settings} manifest={manifest} systemMemoryMb={systemMemoryMb} defaultGameDir={defaultGameDir} saveStatus={saveStatus} statusError={statusError} onUpdate={updateSettings} />
                ) : activeRoute === "showcase" && DevShowcase ? (
                  <Suspense fallback={<div className="flex h-full items-center justify-center text-[13px] text-[var(--text-muted)]">{messages.common.loading}</div>}>
                    <DevShowcase messages={messages} resolvedTheme={resolvedTheme} onToggleTheme={() => updateSettings({ theme: resolvedTheme === "dark" ? "light" : "dark" })} />
                  </Suspense>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      )}

      <div id="opal-modal-root" className="pointer-events-none absolute inset-0 z-40 [&>*]:pointer-events-auto" />
      <CreateAccountModal open={createModalOpen} onClose={() => setCreateModalOpen(false)} messages={messages} existingUsernames={accountsStore.accounts.map((a) => a.username)} onCreated={handleCreated} />
      <AnimatePresence>{booting ? <SplashScreen label={messages.splash.loading} appName={messages.appName} /> : null}</AnimatePresence>
    </div>
  );
}

export default App;