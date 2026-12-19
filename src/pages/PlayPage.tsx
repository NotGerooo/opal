import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DownloadSimple, Play } from "@phosphor-icons/react";
import { Button } from "../components/ui";
import { VersionDropdown } from "../components/VersionDropdown";
import { LoaderDropdown } from "../components/LoaderDropdown";
import { InstallProgressBar, type TaskProgressState } from "../components/InstallProgressBar";
import type { LoaderId } from "../lib/loaders";
import { getCachedVersionManifest, instanceKey, refreshVersionManifest, type VersionEntry } from "../lib/versions";
import {
  cancelEngineTask,
  formatEngineProgressLabel,
  formatSpeed,
  getEngineStatus,
  installVanillaVersion,
  launchVanillaVersion,
  onEngineProgress,
  onEngineState,
  translateEngineError,
  type EngineProgressEvent,
} from "../lib/engine";
import type { Messages } from "../i18n";

interface PlayPageProps {
  messages: Messages;
  selectedVersion: string | null;
  selectedLoader: LoaderId;
  installedKeys: string[];
  hasActiveAccount: boolean;
  onVersionChange: (versionId: string) => void;
  onLoaderChange: (loader: LoaderId) => void;
  onRefreshInstalled: () => Promise<void>;
}

const IDLE: TaskProgressState = { visible: false, label: "", percent: 0, speedText: "", error: null, cancellable: true };

export function PlayPage({
  messages, selectedVersion, selectedLoader, installedKeys, hasActiveAccount, onVersionChange, onLoaderChange, onRefreshInstalled,
}: PlayPageProps) {
  const [versions, setVersions] = useState<VersionEntry[]>([]);
  const [loadingManifest, setLoadingManifest] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "installing" | "playing">("idle");
  const [progress, setProgress] = useState<TaskProgressState>(IDLE);
  const lastActionRef = useRef<"install" | "launch">("install");
  const hideTimerRef = useRef<number | null>(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const applyProgress = useCallback((ev: EngineProgressEvent) => {
    clearHideTimer();
    setProgress({
      visible: true,
      label: formatEngineProgressLabel(ev, messagesRef.current),
      percent: Math.max(0, Math.min(100, ev.percent)),
      speedText: formatSpeed(ev.speedBps),
      error: null,
      cancellable: ev.stage !== "launching",
    });
  }, [clearHideTimer]);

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
        if (active && !cached?.versions?.length) setNotice(messagesRef.current.play.manifestError);
      } finally {
        if (active) setLoadingManifest(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    let unProgress: (() => void) | null = null;
    let unState: (() => void) | null = null;

    void getEngineStatus().then((snap) => {
      if (!mounted) return;
      setStatus(snap.status);
      if (snap.progress && snap.status !== "idle") applyProgress(snap.progress);
    });

    void onEngineProgress((ev) => {
      if (mounted) applyProgress(ev);
    }).then((fn) => { if (mounted) unProgress = fn; else fn(); });

    void onEngineState((ev) => {
      if (!mounted) return;
      clearHideTimer();
      setStatus(ev.status);
      if (ev.status === "playing") {
        void onRefreshInstalled();
        setProgress({ visible: true, label: messagesRef.current.play.progressLaunching, percent: 100, speedText: "", error: null, cancellable: false });
        hideTimerRef.current = window.setTimeout(() => setProgress(IDLE), 1300);
      } else if (ev.status === "idle") {
        void onRefreshInstalled();
        if (ev.error) {
          setProgress({ visible: true, label: "", percent: 100, speedText: "", error: translateEngineError(ev.error, messagesRef.current), cancellable: false });
        } else {
          hideTimerRef.current = window.setTimeout(() => setProgress(IDLE), 350);
        }
      }
    }).then((fn) => { if (mounted) unState = fn; else fn(); });

    return () => {
      mounted = false;
      clearHideTimer();
      if (unProgress) unProgress();
      if (unState) unState();
    };
  }, [applyProgress, clearHideTimer, onRefreshInstalled]);

  const effectiveVersion = useMemo(
    () => selectedVersion ?? versions.find((v) => v.type === "release")?.id ?? null,
    [selectedVersion, versions],
  );
  const currentKey = effectiveVersion ? instanceKey(effectiveVersion, selectedLoader) : null;
  const isInstalled = currentKey ? installedKeys.includes(currentKey) : false;

  const runAction = useCallback(async (mode: "install" | "launch") => {
    if (!effectiveVersion) return;
    if (selectedLoader !== "vanilla") { setNotice(messages.play.loaderPending); return; }
    if (mode === "launch" && !hasActiveAccount) { setNotice(messages.play.noAccount); return; }
    setNotice(null);
    clearHideTimer();
    lastActionRef.current = mode;
    setStatus("installing");
    setProgress({ visible: true, label: messages.play.progressManifest, percent: 2, speedText: "", error: null, cancellable: true });
    try {
      if (mode === "install") await installVanillaVersion(effectiveVersion);
      else await launchVanillaVersion(effectiveVersion);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      setStatus("idle");
      setProgress({ visible: true, label: "", percent: 100, speedText: "", error: translateEngineError(raw, messages), cancellable: false });
    }
  }, [clearHideTimer, effectiveVersion, hasActiveAccount, messages, selectedLoader]);

  const handleCancel = useCallback(() => {
    void cancelEngineTask();
    setProgress((p) => ({ ...p, cancellable: false }));
  }, []);

  const label = status === "playing" ? messages.play.actionPlaying : isInstalled ? messages.play.actionPlay : messages.play.actionInstall;
  const loaderUnsupported = selectedLoader !== "vanilla";

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-6 pb-10">
      <div className="flex flex-col items-center gap-4">
        <Button
          variant="primary"
          size="lg"
          disabled={!effectiveVersion || status === "playing" || loaderUnsupported}
          loading={status === "installing"}
          onClick={() => { if (status === "idle" && effectiveVersion) void runAction(isInstalled ? "launch" : "install"); }}
          leftIcon={status === "playing" ? undefined : isInstalled ? <Play size={15} weight="fill" /> : <DownloadSimple size={15} weight="regular" />}
          className="min-w-[152px] px-7"
        >
          {label}
        </Button>

        <div className="flex items-center gap-2.5">
          <VersionDropdown versions={versions} value={effectiveVersion} activeLoader={selectedLoader} installedKeys={installedKeys} loading={loadingManifest} disabled={status !== "idle"} messages={messages} onChange={onVersionChange} />
          <LoaderDropdown value={selectedLoader} disabled={status !== "idle"} messages={messages} onChange={(l) => { setNotice(null); onLoaderChange(l); }} />
        </div>

        {loaderUnsupported ? <p className="text-[12px] text-[var(--text-muted)]">{messages.play.loaderPending}</p> : notice ? <p className="text-[12px] text-[var(--text-muted)]">{notice}</p> : null}
      </div>

      <InstallProgressBar state={progress} messages={messages} onCancel={handleCancel} onRetry={() => { void runAction(lastActionRef.current); }} onDismiss={() => setProgress(IDLE)} />
    </div>
  );
}