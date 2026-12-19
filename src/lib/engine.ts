import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type { Messages } from "../i18n";

export type EngineStatusKind = "idle" | "installing" | "playing";

export interface EngineProgressEvent {
  stage: string;
  current: number;
  total: number;
  percent: number;
  speedBps: number;
  versionId: string;
}

export interface EngineStateEvent {
  status: EngineStatusKind;
  versionId: string | null;
  error: string | null;
  exitCode: number | null;
  logName: string | null;
}

export interface EngineStatusSnapshot {
  status: EngineStatusKind;
  versionId: string | null;
  progress: EngineProgressEvent | null;
  error: string | null;
}

export const installVanillaVersion = (versionId: string) =>
  invoke<void>("install_vanilla_version", { versionId });

export const launchVanillaVersion = (versionId: string) =>
  invoke<void>("launch_vanilla_version", { versionId });

export const cancelEngineTask = () =>
  invoke<void>("cancel_engine_task");

export const getEngineStatus = () =>
  invoke<EngineStatusSnapshot>("get_engine_status");

export const onEngineProgress = (cb: (ev: EngineProgressEvent) => void): Promise<UnlistenFn> =>
  listen<EngineProgressEvent>("opal://engine-progress", (event) => cb(event.payload));

export const onEngineState = (cb: (ev: EngineStateEvent) => void): Promise<UnlistenFn> =>
  listen<EngineStateEvent>("opal://engine-state", (event) => cb(event.payload));

export function formatSpeed(bps: number): string {
  if (!Number.isFinite(bps) || bps < 1024) return "";
  const mb = bps / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB/s`;
  return `${Math.round(bps / 1024)} KB/s`;
}

export function formatEngineProgressLabel(ev: EngineProgressEvent, messages: Messages): string {
  switch (ev.stage) {
    case "manifest": return messages.play.progressManifest;
    case "java": return messages.play.progressJava;
    case "javaDownload": return messages.play.progressJavaDownload;
    case "javaExtract": return messages.play.progressJavaExtract;
    case "libraries": return ev.total > 0 ? `${messages.play.progressLibraries} ${ev.current}/${ev.total}` : messages.play.progressLibraries;
    case "natives": return messages.play.progressNatives;
    case "assets": return ev.total > 0 ? `${messages.play.progressAssets} ${ev.current}/${ev.total}` : messages.play.progressAssets;
    case "finalize": return messages.play.progressFinalize;
    case "launching": return messages.play.progressLaunching;
    default: return messages.play.progressFinalize;
  }
}

export function translateEngineError(raw: string, messages: Messages): string {
  if (raw === "ERR_OFFLINE" || raw.startsWith("ERR_OFFLINE::")) return messages.play.errOffline;
  if (raw === "ERR_DISK_FULL") return messages.play.errDiskFull;
  if (raw === "ERR_HASH") return messages.play.errHash;
  if (raw === "ERR_JAVA_MANUAL") return messages.play.errJavaManual;
  if (raw === "ERR_NO_ACCOUNT") return messages.play.noAccount;
  if (raw.startsWith("ERR_CRASH::")) {
    const [, code = "?", log = ""] = raw.split("::");
    return log ? `${messages.play.errCrashed} ${code} (${log})` : `${messages.play.errCrashed} ${code}`;
  }
  if (raw.startsWith("ERR_HTTP::")) {
    const code = raw.split("::")[1] ?? "";
    return `${messages.play.errOffline} (HTTP ${code})`;
  }
  return raw || messages.play.progressError;
}