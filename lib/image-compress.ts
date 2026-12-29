export interface CompressedImageResult {
  dataUrl: string;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
  mimeType: string;
}

const MAX_DIMENSION = 900;
const FALLBACK_DIMENSION = 640;
const TARGET_MAX_CHARS = 220_000;
export const MAX_IMAGE_DATA_URL_LENGTH = 450_000;

export function isImageDataUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^data:image\/(webp|jpeg|jpg|png);base64,/i.test(value.trim());
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return dataUrl.length;
  const base64Len = dataUrl.length - commaIdx - 1;
  return Math.round((base64Len * 3) / 4);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("No se pudo leer la imagen seleccionada."));
    img.src = src;
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("No se pudo leer el archivo."));
      }
    };
    reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
    reader.readAsDataURL(file);
  });
}

function renderToDataUrl(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): { dataUrl: string; width: number; height: number; mimeType: string } {
  const srcW = img.naturalWidth || img.width || 1;
  const srcH = img.naturalHeight || img.height || 1;

  const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
  const width = Math.max(1, Math.round(srcW * scale));
  const height = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("El navegador no pudo procesar la imagen.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);

  // Intentar WebP (más ligero y mantiene transparencias)
  let mimeType = "image/webp";
  let dataUrl = canvas.toDataURL("image/webp", quality);

  // Fallback a JPEG si el navegador no soporta codificar WebP
  if (!dataUrl.startsWith("data:image/webp")) {
    mimeType = "image/jpeg";
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }

  return { dataUrl, width, height, mimeType };
}

/**
 * Redimensiona y comprime una imagen en el navegador antes de guardarla en BD.
 */
export async function compressImageFile(
  file: File
): Promise<CompressedImageResult> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Selecciona un archivo de imagen válido (JPG, PNG o WebP).");
  }

  const rawDataUrl = await fileToDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  let attempt = renderToDataUrl(img, MAX_DIMENSION, 0.78);

  if (attempt.dataUrl.length > TARGET_MAX_CHARS) {
    attempt = renderToDataUrl(img, FALLBACK_DIMENSION, 0.65);
  }

  if (attempt.dataUrl.length > MAX_IMAGE_DATA_URL_LENGTH) {
    attempt = renderToDataUrl(img, 520, 0.55);
  }

  if (attempt.dataUrl.length > MAX_IMAGE_DATA_URL_LENGTH) {
    throw new Error(
      "La imagen sigue siendo demasiado pesada incluso comprimida. Prueba con otra foto más pequeña."
    );
  }

  return {
    dataUrl: attempt.dataUrl,
    originalSize: file.size,
    compressedSize: estimateDataUrlBytes(attempt.dataUrl),
    width: attempt.width,
    height: attempt.height,
    mimeType: attempt.mimeType,
  };
}
