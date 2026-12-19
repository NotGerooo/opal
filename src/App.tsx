import { useEffect, useState, type CSSProperties } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Titlebar } from "./components/Titlebar";
import {
  GlassTestCard,
  type BackdropMode,
  type PlatformWindowInfo,
  type ThemeMode,
} from "./components/GlassTestCard";
import { getMessages } from "./i18n";

interface PanoramaEntry {
  id: string;
  label: string;
  file: string;
  theme: ThemeMode;
}

interface PanoramaManifest {
  panoramas: PanoramaEntry[];
}

const DEFAULT_PANORAMAS: Record<ThemeMode, string> = {
  dark: "/panoramas/horizon-slate.png",
  light: "/panoramas/horizon-limestone.png",
};

export function App() {
  const messages = getMessages("es");
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [backdrop, setBackdrop] = useState<BackdropMode>("panorama");
  const [blurPx, setBlurPx] = useState<number>(22);
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [panoramaFiles, setPanoramaFiles] =
    useState<Record<ThemeMode, string>>(DEFAULT_PANORAMAS);
  const [platformInfo, setPlatformInfo] = useState<PlatformWindowInfo | null>(
    null,
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    let active = true;

    fetch("/panoramas/manifest.json")
      .then((res) => (res.ok ? (res.json() as Promise<PanoramaManifest>) : null))
      .then((data) => {
        if (!active || !data?.panoramas?.length) return;
        const dark = data.panoramas.find((item) => item.theme === "dark")?.file;
        const light = data.panoramas.find((item) => item.theme === "light")?.file;
        setPanoramaFiles({
          dark: dark ?? DEFAULT_PANORAMAS.dark,
          light: light ?? DEFAULT_PANORAMAS.light,
        });
      })
      .catch(() => {});

    invoke<PlatformWindowInfo>("get_platform_window_info")
      .then((info) => {
        if (active) setPlatformInfo(info);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const shellStyle: CSSProperties = {
    borderRadius: isMaximized ? "0px" : "var(--radius-window)",
    "--glass-blur": `${blurPx}px`,
  } as CSSProperties;

  return (
    <div
      style={shellStyle}
      className="relative flex h-full w-full flex-col overflow-hidden border border-[var(--window-border)] bg-[var(--bg-solid)] transition-[border-radius,background-color] duration-[280ms] ease-[var(--ease-out-quart)]"
    >
      {backdrop === "panorama" ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={panoramaFiles[theme]}
            alt=""
            className="opal-panorama-drift h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[var(--panorama-scrim)] transition-colors duration-[280ms]" />
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-[var(--bg-solid)] transition-colors duration-[280ms]" />
      )}

      <Titlebar
        messages={messages}
        isMaximized={isMaximized}
        onMaximizedChange={setIsMaximized}
      />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-8">
        <GlassTestCard
          messages={messages}
          theme={theme}
          backdrop={backdrop}
          blurPx={blurPx}
          platformInfo={platformInfo}
          onThemeChange={setTheme}
          onBackdropChange={setBackdrop}
          onBlurChange={setBlurPx}
        />
      </main>

      <footer className="relative z-10 flex items-center justify-center pb-4">
        <p className="text-[11px] tracking-[0.01em] text-[var(--text-muted)]">
          {messages.phase0.legal}
        </p>
      </footer>
    </div>
  );
}

export default App;
