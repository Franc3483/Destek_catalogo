"use client";

import { useEffect, useState } from "react";

interface SmartProductImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
  onError?: () => void;
}

/**
 * Muestra una imagen de producto y, si el servidor permite lectura de píxeles (CORS),
 * recorta automáticamente los márgenes blancos/transparentes excesivos para centrar
 * el producto real dentro del contenedor. Si CORS no lo permite, muestra la original.
 */
export function SmartProductImage({
  src,
  alt,
  className = "",
  loading,
  onError,
}: SmartProductImageProps) {
  const [trimmedSrc, setTrimmedSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    setTrimmedSrc(null);

    const probe = new Image();
    probe.crossOrigin = "anonymous";
    probe.referrerPolicy = "no-referrer";

    probe.onload = () => {
      if (cancelled || !probe.naturalWidth || !probe.naturalHeight) return;

      try {
        // Escala reducida para detectar bordes en pocos milisegundos
        const maxSample = 200;
        const scale = Math.min(
          1,
          maxSample / Math.max(probe.naturalWidth, probe.naturalHeight)
        );
        const sw = Math.max(1, Math.round(probe.naturalWidth * scale));
        const sh = Math.max(1, Math.round(probe.naturalHeight * scale));

        const sampleCanvas = document.createElement("canvas");
        sampleCanvas.width = sw;
        sampleCanvas.height = sh;
        const sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
        if (!sctx) return;

        sctx.drawImage(probe, 0, 0, sw, sh);
        const { data } = sctx.getImageData(0, 0, sw, sh);

        let minX = sw;
        let minY = sh;
        let maxX = -1;
        let maxY = -1;

        for (let y = 0; y < sh; y++) {
          for (let x = 0; x < sw; x++) {
            const idx = (y * sw + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];

            // Detecta píxeles visibles que no sean blanco puro/casi blanco
            const isContent = a > 20 && (r < 245 || g < 245 || b < 245);
            if (isContent) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX < minX || maxY < minY) return;

        const boxW = maxX - minX + 1;
        const boxH = maxY - minY + 1;

        // Solo recorta si hay margen blanco significativo (> 8% en algún eje)
        const widthRatio = boxW / sw;
        const heightRatio = boxH / sh;
        if (widthRatio > 0.92 && heightRatio > 0.92) return;
        if (widthRatio < 0.04 || heightRatio < 0.04) return;

        // Mapea a resolución original con un 4% de respiro alrededor del producto
        const origX = Math.floor((minX / sw) * probe.naturalWidth);
        const origY = Math.floor((minY / sh) * probe.naturalHeight);
        const origW = Math.ceil((boxW / sw) * probe.naturalWidth);
        const origH = Math.ceil((boxH / sh) * probe.naturalHeight);

        const pad = Math.round(Math.max(origW, origH) * 0.04);
        const sx = Math.max(0, origX - pad);
        const sy = Math.max(0, origY - pad);
        const ex = Math.min(probe.naturalWidth, origX + origW + pad);
        const ey = Math.min(probe.naturalHeight, origY + origH + pad);
        const cw = ex - sx;
        const ch = ey - sy;
        if (cw <= 0 || ch <= 0) return;

        const outCanvas = document.createElement("canvas");
        outCanvas.width = cw;
        outCanvas.height = ch;
        const octx = outCanvas.getContext("2d");
        if (!octx) return;

        octx.drawImage(probe, sx, sy, cw, ch, 0, 0, cw, ch);
        outCanvas.toBlob(
          (blob) => {
            if (!blob || cancelled) return;
            objectUrl = URL.createObjectURL(blob);
            setTrimmedSrc(objectUrl);
          },
          "image/png",
          0.95
        );
      } catch {
        // Si el servidor externo bloquea CORS para lectura de píxeles, usa la imagen original
      }
    };

    probe.src = src;

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  return (
    <img
      src={trimmedSrc || src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={onError}
      className={className}
    />
  );
}
