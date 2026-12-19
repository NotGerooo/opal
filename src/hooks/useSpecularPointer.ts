import { useCallback, type PointerEvent } from "react";

interface SpecularHandlers<T extends HTMLElement> {
  onPointerMove: (event: PointerEvent<T>) => void;
  onPointerLeave: (event: PointerEvent<T>) => void;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Actualiza --spec-x / --spec-y sin re-renders para el micro-reflejo óptico. */
export function useSpecularPointer<T extends HTMLElement>(
  enabled = true,
  externalMove?: (event: PointerEvent<T>) => void,
  externalLeave?: (event: PointerEvent<T>) => void,
): SpecularHandlers<T> {
  const onPointerMove = useCallback(
    (event: PointerEvent<T>) => {
      if (enabled && !prefersReducedMotion()) {
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const x = ((event.clientX - rect.left) / rect.width) * 100;
          const y = ((event.clientY - rect.top) / rect.height) * 100;
          event.currentTarget.style.setProperty("--spec-x", `${x.toFixed(1)}%`);
          event.currentTarget.style.setProperty("--spec-y", `${y.toFixed(1)}%`);
        }
      }
      externalMove?.(event);
    },
    [enabled, externalMove],
  );

  const onPointerLeave = useCallback(
    (event: PointerEvent<T>) => {
      event.currentTarget.style.removeProperty("--spec-x");
      event.currentTarget.style.removeProperty("--spec-y");
      externalLeave?.(event);
    },
    [externalLeave],
  );

  return { onPointerMove, onPointerLeave };
}