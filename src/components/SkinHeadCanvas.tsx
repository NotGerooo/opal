import { useEffect, useRef } from "react";

interface SkinHeadCanvasProps {
  src: string;
  size: number;
  className?: string;
  alt?: string;
}

/** Renderiza la cabeza de una skin Minecraft (base + sombrero) sin suavizado. */
export function SkinHeadCanvas({
  src,
  size,
  className = "",
  alt = "",
}: SkinHeadCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 8, 8, 8, 8, 0, 0, 8, 8);
      if (img.naturalWidth >= 64 && img.naturalHeight >= 32) {
        ctx.drawImage(img, 40, 8, 8, 8, 0, 0, 8, 8);
      }
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src]);

  return (
    <canvas
      ref={canvasRef}
      width={8}
      height={8}
      aria-label={alt || undefined}
      role={alt ? "img" : "presentation"}
      style={{ width: size, height: size }}
      className={`opal-pixelated shrink-0 rounded-[4px] ${className}`}
    />
  );
}