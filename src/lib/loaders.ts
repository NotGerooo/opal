export type LoaderId = "vanilla" | "fabric" | "forge" | "neoforge" | "quilt";

export interface LoaderMeta {
  id: LoaderId;
  colorVar: string;
  inkVar: string;
}

export const LOADER_LIST: readonly LoaderMeta[] = [
  {
    id: "vanilla",
    colorVar: "var(--loader-vanilla)",
    inkVar: "var(--loader-vanilla-ink)",
  },
  {
    id: "fabric",
    colorVar: "var(--loader-fabric)",
    inkVar: "var(--loader-fabric)",
  },
  {
    id: "forge",
    colorVar: "var(--loader-forge)",
    inkVar: "var(--loader-forge)",
  },
  {
    id: "neoforge",
    colorVar: "var(--loader-neoforge)",
    inkVar: "var(--loader-neoforge)",
  },
  {
    id: "quilt",
    colorVar: "var(--loader-quilt)",
    inkVar: "var(--loader-quilt)",
  },
] as const;

export const LOADER_META: Record<LoaderId, LoaderMeta> = {
  vanilla: LOADER_LIST[0],
  fabric: LOADER_LIST[1],
  forge: LOADER_LIST[2],
  neoforge: LOADER_LIST[3],
  quilt: LOADER_LIST[4],
};