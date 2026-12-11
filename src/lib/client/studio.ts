/**
 * Browser-side "photo studio": background removal (open-source IS-Net model
 * via @imgly/background-removal, runs on-device — the weaver's photo never
 * leaves the phone for this step) + compositing onto a clean backdrop.
 */

export type Backdrop = { id: string; label: string; labelOr: string; inner: string; outer: string; floor: string };

/** Backdrops named after the yarns and dyes of the loom. */
export const BACKDROPS: Backdrop[] = [
  { id: "kora", label: "Kora (raw cotton)", labelOr: "କୋରା", inner: "#f7f4ee", outer: "#d9d2c3", floor: "rgba(40,30,20,0.22)" },
  { id: "kala", label: "Kala (black)", labelOr: "କଳା", inner: "#34302c", outer: "#0e0d0c", floor: "rgba(0,0,0,0.45)" },
  { id: "nila", label: "Nila (indigo)", labelOr: "ନୀଳ", inner: "#3a4ea6", outer: "#141c4c", floor: "rgba(0,0,0,0.4)" },
  { id: "rani", label: "Rani (pink)", labelOr: "ରାଣୀ", inner: "#f3c7d6", outer: "#d98aa6", floor: "rgba(80,10,40,0.25)" },
];

export function loadImage(src: Blob | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = typeof src === "string" ? src : URL.createObjectURL(src);
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read the photo"));
    img.src = url;
  });
}

function canvasToBlob(c: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Canvas export failed"))), type, quality));
}

/** Resize so the long side is at most `maxSide` (keeps phone photos small and fast). */
export async function downscale(src: Blob | HTMLImageElement, maxSide: number, type = "image/jpeg", quality = 0.86): Promise<Blob> {
  const img = src instanceof HTMLImageElement ? src : await loadImage(src);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * scale);
  c.height = Math.round(img.naturalHeight * scale);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return canvasToBlob(c, type, quality);
}

export function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
}

type BgLib = typeof import("@imgly/background-removal");
let lib: Promise<BgLib> | null = null;
const loadLib = () => (lib ??= import("@imgly/background-removal"));

const BG_CONFIG = {
  model: "isnet_fp16" as const,
  output: { format: "image/png" as const, quality: 0.9 },
};

/** Warm the model cache while the weaver is still choosing a photo. */
export async function preloadBackgroundModel(): Promise<void> {
  try {
    const { preload } = await loadLib();
    await preload(BG_CONFIG);
  } catch {
    /* preload is best-effort */
  }
}

export async function removeBackground(photo: Blob, onProgress?: (pct: number, stage: string) => void): Promise<Blob> {
  const { removeBackground } = await loadLib();
  return removeBackground(photo, {
    ...BG_CONFIG,
    progress: (key: string, current: number, total: number) => {
      const stage = key.startsWith("fetch") ? "Downloading the on-device model (first time only)" : "Removing background";
      onProgress?.(total ? Math.round((current / total) * 100) : 0, stage);
    },
  });
}

/** Bounding box of non-transparent pixels, measured on a small copy for speed. */
function alphaBox(img: HTMLImageElement): { x: number; y: number; w: number; h: number; coverage: number } {
  const S = 256;
  const scale = S / Math.max(img.naturalWidth, img.naturalHeight);
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  let minX = w, minY = h, maxX = -1, maxY = -1, solid = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        solid++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  if (maxX < 0) return { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight, coverage: 0 };
  const inv = 1 / scale;
  return {
    x: Math.max(0, (minX - 1) * inv),
    y: Math.max(0, (minY - 1) * inv),
    w: Math.min(img.naturalWidth, (maxX - minX + 3) * inv),
    h: Math.min(img.naturalHeight, (maxY - minY + 3) * inv),
    coverage: solid / (w * h),
  };
}

export type StudioShot = { blob: Blob; coverage: number };

/**
 * Compose a 4:5 catalogue shot: gradient backdrop, soft floor shadow, the
 * product centred with a drop shadow and a gentle colour lift.
 * When `cutout` is null the original photo is framed instead (fallback).
 */
export async function composeStudio(source: Blob, backdrop: Backdrop, isCutout: boolean): Promise<StudioShot> {
  const img = await loadImage(source);
  const W = 1200, H = 1500;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;

  const g = ctx.createRadialGradient(W / 2, H * 0.42, W * 0.1, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, backdrop.inner);
  g.addColorStop(1, backdrop.outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const box = isCutout ? alphaBox(img) : { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight, coverage: 1 };
  const pad = isCutout ? 0.84 : 0.8;
  const scale = Math.min((W * pad) / box.w, (H * pad) / box.h);
  const dw = box.w * scale, dh = box.h * scale;
  const dx = (W - dw) / 2, dy = (H - dh) / 2 + H * 0.01;

  // floor shadow
  ctx.save();
  ctx.fillStyle = backdrop.floor;
  ctx.filter = "blur(28px)";
  ctx.beginPath();
  ctx.ellipse(W / 2, dy + dh - 6, dw * 0.46, Math.max(18, dh * 0.035), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 20;
  ctx.filter = "saturate(1.08) contrast(1.05) brightness(1.03)";
  if (!isCutout) {
    // rounded frame for the fallback
    const r = 28;
    ctx.beginPath();
    ctx.roundRect(dx, dy, dw, dh, r);
    ctx.clip();
  }
  ctx.drawImage(img, box.x, box.y, box.w, box.h, dx, dy, dw, dh);
  ctx.restore();

  const blob = await canvasToBlob(c, "image/jpeg", 0.9);
  return { blob, coverage: box.coverage };
}
