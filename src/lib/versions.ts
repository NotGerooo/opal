import { invoke } from "@tauri-apps/api/core";
import type { LoaderId } from "./loaders";

export interface VersionEntry {
  id: string;
  type: "release" | "snapshot" | "old_beta" | "old_alpha" | string;
  releaseTime: string;
  url: string;
}

export interface VersionManifestCache {
  latest: { release: string; snapshot: string };
  versions: VersionEntry[];
  fetchedAt: number;
}

const KEY = "opal.installed.sim.v1";
export const instanceKey = (v: string, l: LoaderId) => `${v}::${l}`;

export function loadSimulatedInstalled(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch { return []; }
}

export function saveSimulatedInstalled(keys: string[]): void {
  try { window.localStorage.setItem(KEY, JSON.stringify(keys)); } catch {}
}

export async function getCachedVersionManifest(): Promise<VersionManifestCache | null> {
  try { return await invoke<VersionManifestCache | null>("get_cached_version_manifest"); } catch { return null; }
}

export const refreshVersionManifest = () =>
  invoke<VersionManifestCache>("refresh_version_manifest");