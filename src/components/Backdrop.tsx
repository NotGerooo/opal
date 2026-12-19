import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { BackdropMode, ResolvedTheme } from "../lib/settings";

export interface PanoramaEntry {
  id: string;
  labelKey: "horizonSlate" | "horizonObsidian" | "horizonLimestone";
  file: string;
  theme: ResolvedTheme;
}

export interface PanoramaManifest {
  rotationIntervalMs?: number;
  panoramas: PanoramaEntry[];
}

export const FALLBACK_MANIFEST: PanoramaManifest = {
  rotationIntervalMs: 24000,
  panoramas: [
    {
      id: "horizon-slate",
      labelKey: "horizonSlate",
      file: "/panoramas/horizon-slate.svg",
      theme: "dark",
    },
    {
      id: "horizon-obsidian",
      labelKey: "horizonObsidian",
      file: "/panoramas/horizon-obsidian.svg",
      theme: "dark",
    },
    {
      id: "horizon-limestone",
      labelKey: "horizonLimestone",
      file: "/panoramas/horizon-limestone.svg",
      theme: "light",
    },
  ],
};

interface BackdropProps {
  mode: BackdropMode;
  theme: ResolvedTheme;
  manifest: PanoramaManifest;
  selectedId: string | null;
  rotationEnabled: boolean;
}

const EASE_OUT_QUART = [0.22, 1, 0.36, 1] as const;

/** Fondo principal: panorama con deriva lenta y rotación o color sólido. */
export function Backdrop({
  mode,
  theme,
  manifest,
  selectedId,
  rotationEnabled,
}: BackdropProps) {
  const [rotationIndex, setRotationIndex] = useState(0);

  const matchingPanoramas = useMemo(() => {
    const byTheme = manifest.panoramas.filter((item) => item.theme === theme);
    return byTheme.length > 0 ? byTheme : manifest.panoramas;
  }, [manifest.panoramas, theme]);

  useEffect(() => {
    setRotationIndex(0);
  }, [theme]);

  useEffect(() => {
    if (
      mode !== "panorama" ||
      !rotationEnabled ||
      selectedId !== null ||
      matchingPanoramas.length <= 1
    ) {
      return undefined;
    }

    const interval = Math.max(8000, manifest.rotationIntervalMs ?? 24000);
    const timer = window.setInterval(() => {
      setRotationIndex((prev) => (prev + 1) % matchingPanoramas.length);
    }, interval);

    return () => window.clearInterval(timer);
  }, [
    mode,
    rotationEnabled,
    selectedId,
    matchingPanoramas.length,
    manifest.rotationIntervalMs,
  ]);

  const activePanorama = useMemo(() => {
    if (selectedId) {
      const explicit = manifest.panoramas.find((item) => item.id === selectedId);
      if (explicit) return explicit;
    }
    return matchingPanoramas[rotationIndex % matchingPanoramas.length] ?? null;
  }, [manifest.panoramas, matchingPanoramas, rotationIndex, selectedId]);

  if (mode === "solid" || !activePanorama) {
    return (
      <div className="pointer-events-none absolute inset-0 bg-[var(--bg-solid)] transition-colors duration-[var(--duration-normal)]" />
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[var(--bg-solid)]">
      <AnimatePresence mode="sync">
        <motion.img
          key={activePanorama.id}
          src={activePanorama.file}
          alt=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: EASE_OUT_QUART }}
          className="opal-panorama-drift absolute inset-0 h-full w-full object-cover"
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-[var(--panorama-scrim)] transition-colors duration-[var(--duration-normal)]" />
    </div>
  );
}