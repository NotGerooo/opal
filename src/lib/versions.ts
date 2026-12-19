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

export const instanceKey = (v: string, l: LoaderId) => `${v}::${l}`;

export async function listInstalledVanillaVersions(gameDir?: string | null): Promise<string[]> {
  try {
    return await invoke<string[]>("list_installed_versions", { gameDir: gameDir ?? null });
  } catch {
    return [];
  }
}

export async function getCachedVersionManifest(): Promise<VersionManifestCache | null> {
  try {
    return await invoke<VersionManifestCache | null>("get_cached_version_manifest");
  } catch {
    return null;
  }
}

export const refreshVersionManifest = () =>
  invoke<VersionManifestCache>("refresh_version_manifest");