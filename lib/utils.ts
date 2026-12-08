import { DEFAULT_RENDER_RATIO, RENDER_ASPECT_RATIOS, STORAGE_PATHS } from "./constants";

export const generateId = (): string => Date.now().toString();

export const randomSlug = (): string =>
  `archroom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const getMimeFromDataUrl = (dataUrl: string): string => {
  const m = /^data:([^;,]+)[;,]/.exec(dataUrl);
  return m?.[1] ?? "image/png";
};

export const getExtensionFromMime = (mime: string): string => {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    default:
      return "png";
  }
};

export const splitDataUrl = (dataUrl: string): { mimeType: string; base64: string } => ({
  mimeType: getMimeFromDataUrl(dataUrl),
  base64: dataUrl.slice(dataUrl.indexOf(",") + 1),
});

export const dataUrlToBlob = async (dataUrl: string): Promise<Blob> => {
  const res = await fetch(dataUrl);
  return res.blob();
};

export const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** Re-encode any image (data URL or URL) as a PNG Blob via canvas. */
export const toPngBlob = async (src: string): Promise<Blob> => {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = src;
  });
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  canvas.getContext("2d")!.drawImage(img, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG conversion failed"))), "image/png"),
  );
};

/** Load an image (data URL or URL) and resolve its natural pixel dimensions. */
export const getImageDimensions = (src: string): Promise<{ width: number; height: number }> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = src;
  });

/**
 * Snap an image's aspect ratio to the nearest supported ratio (compared
 * logarithmically so landscape and portrait are treated symmetrically).
 */
export const nearestAspectRatio = (
  width: number,
  height: number,
  ratios: ReadonlyArray<readonly [number, number]> = RENDER_ASPECT_RATIOS,
): { w: number; h: number } => {
  if (!width || !height) return DEFAULT_RENDER_RATIO;
  const target = width / height;
  let best: readonly [number, number] = ratios[0];
  let bestScore = Infinity;
  for (const ratio of ratios) {
    const score = Math.abs(Math.log(ratio[0] / ratio[1] / target));
    if (score < bestScore) {
      bestScore = score;
      best = ratio;
    }
  }
  return { w: best[0], h: best[1] };
};

export const buildFsPath = (projectId: string, kind: "source" | "rendered", ext: string) =>
  `${STORAGE_PATHS.ROOT}/${projectId}/${kind === "source" ? STORAGE_PATHS.SOURCE : STORAGE_PATHS.RENDERED}.${ext}`;

export const buildHostedUrl = (subdomain: string, path: string) =>
  `https://${subdomain}.puter.site/${path}`;

export const isDataUrl = (s: string) => s.startsWith("data:");
export const isHostedUrl = (s: string) => /^https?:\/\//.test(s);

export const downloadImage = async (src: string, filename: string) => {
  const blob = isDataUrl(src) ? await dataUrlToBlob(src) : await (await fetch(src)).blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
