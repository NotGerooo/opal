import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DownloadSimple, Play } from "@phosphor-icons/react";
import { Button } from "../components/ui";
import { VersionDropdown } from "../components/VersionDropdown";
import { LoaderDropdown } from "../components/LoaderDropdown";
import { InstallProgressBar, type TaskProgressState } from "../components/InstallProgressBar";
import type { LoaderId } from "../lib/loaders";
import { getCachedVersionManifest, instanceKey, refreshVersionManifest, type VersionEntry } from "../lib/versions";
import type { Messages } from "../i18n";

interface PlayPageProps {
  messages: Messages;
  selectedVersion: string | null;
  selectedLoader: LoaderId;
  installedKeys: string[];
  onVersionChange: (versionId: string) => void;
  onLoaderChange: (loader: LoaderId) => void;
  onMarkInstalled: (key: string) => void;
}

const IDLE: TaskProgressState = { visible: false, label: "", percent: 0, speedText: "", error: null, cancellable: true };

export function PlayPage({
  messages, selectedVersion, selectedLoader, installedKeys, onVersionChange, onLoaderChange, onMarkInstalled,
}: PlayPageProps) {
  const [versions, setVersions] = useState<VersionEntry[]>([]);
  const [loadingManifest, setLoadingManifest] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "installing" | "playing">("idle");
  const [progress, setProgress] = useState<TaskProgressState>(IDLE);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    let active = true;
    async function load() {
      const cached = await getCachedVersionManifest();
      if (!active) return;
      if (cached?.versions?.length) {
        setVersions(cached.versions);
        setLoadingManifest(false);
        if (!selectedVersion && cached.latest.release) onVersionChange(cached.latest.release);
      }
      try {
        const fresh = await refreshVersionManifest();
        if (!active) return;
        setVersions(fresh.versions);
        setNotice(null);
        if (!selectedVersion && fresh.latest.release) onVersionChange(fresh.latest.release);
      } catch {
        if (active && !cached?.versions?.length) setNotice(messages.play.manifestError);
      } finally {
        if (active) setLoadingManifest(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const effectiveVersion = useMemo(
    () => selectedVersion ?? versions.find((v) => v.type === "release")?.id ?? null,
    [selectedVersion, versions],
  );
  const currentKey = effectiveVersion ? instanceKey(effectiveVersion, selectedLoader) : null;
  const isInstalled = currentKey ? installedKeys.includes(currentKey) : false;

  function startInstall() {
    if (!effectiveVersion || !currentKey) return;
    clearTimer();
    setStatus("installing");
    let step = 0;
    setProgress({ visible: true, label: messages.play.progressJava, percent: 4, speedText: "14.2 MB/s", error: null, cancellable: true });
    timerRef.current = window.setInterval(() => {
      step += 1;
      const pct = Math.min(100, step * 5);
      let label = messages.play.progressJava;
      let speed = "12.8 MB/s";
      if (pct >= 20 && pct < 60) {
        label = `${messages.play.progressLibraries} ${Math.min(85, Math.round(((pct - 20) / 40) * 85))}/85`;
        speed = "24.6 MB/s";
      } else if (pct >= 60 && pct < 92) {
        label = `${messages.play.progressAssets} ${Math.min(140, Math.round(((pct - 60) / 32) * 140))}/140`;
        speed = "31.2 MB/s";
      } else if (pct >= 92) {
        label = messages.play.progressFinalize;
        speed = "";
      }
      setProgress({ visible: true, label, percent: pct, speedText: speed, error: null, cancellable: true });
      if (pct >= 100) {
        clearTimer();
        onMarkInstalled(currentKey);
        setStatus("idle");
        window.setTimeout(() => setProgress(IDLE), 450);
      }
    }, 180);
  }

  function startLaunch() {
    clearTimer();
    setStatus("playing");
    setProgress({ visible: true, label: messages.play.progressLaunching, percent: 100, speedText: "", error: null, cancellable: false });
    window.setTimeout(() => setProgress(IDLE), 1400);
    window.setTimeout(() => setStatus("idle"), 4200);
  }

  function handleCancel() {
    clearTimer();
    setStatus("idle");
    setProgress(IDLE);
  }

  const label = status === "playing" ? messages.play.actionPlaying : isInstalled ? messages.play.actionPlay : messages.play.actionInstall;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-6 pb-10">
      <div className="flex flex-col items-center gap-4">
        <Button
          variant="primary"
          size="lg"
          disabled={!effectiveVersion || status === "playing"}
          loading={status === "installing"}
          onClick={() => { if (status === "idle" && effectiveVersion) { if (isInstalled) startLaunch(); else startInstall(); } }}
          leftIcon={status === "playing" ? undefined : isInstalled ? <Play size={15} weight="fill" /> : <DownloadSimple size={15} weight="regular" />}
          className="min-w-[152px] px-7"
        >
          {label}
        </Button>

        <div className="flex items-center gap-2.5">
          <VersionDropdown
            versions={versions}
            value={effectiveVersion}
            activeLoader={selectedLoader}
            installedKeys={installedKeys}
            loading={loadingManifest}
            disabled={status !== "idle"}
            messages={messages}
            onChange={onVersionChange}
          />
          <LoaderDropdown
            value={selectedLoader}
            disabled={status !== "idle"}
            messages={messages}
            onChange={onLoaderChange}
          />
        </div>

        {notice ? <p className="text-[12px] text-[var(--text-muted)]">{notice}</p> : null}
      </div>

      <InstallProgressBar state={progress} messages={messages} onCancel={handleCancel} onRetry={startInstall} onDismiss={() => setProgress(IDLE)} />
    </div>
  );
}