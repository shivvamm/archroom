import puter from "@heyputer/puter.js";
import {
  GEMINI_MODEL,
  GEMINI_PROVIDER,
  PROJECT_NAME_PROMPT,
  ARCHROOM_RENDER_PROMPT,
} from "./constants";
import { blobToDataUrl, getImageDimensions, nearestAspectRatio, splitDataUrl } from "./utils";

export const fetchAsDataURL = async (url: string): Promise<string> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch image (${res.status})`);
  return blobToDataUrl(await res.blob());
};

/** Pull plain text out of a chat response's content (string or content-parts array). */
const extractChatText = (content: unknown): string => {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === "string" ? part : ((part as { text?: string })?.text ?? "")))
      .join(" ")
      .trim();
  }
  return "";
};

export const generate3DView = async ({
  sourceImage,
}: Generate3DViewParams): Promise<Generate3DViewResult> => {
  const dataUrl = sourceImage.startsWith("data:") ? sourceImage : await fetchAsDataURL(sourceImage);
  const { base64, mimeType } = splitDataUrl(dataUrl);

  // Match the render's aspect ratio to the plan so it isn't forced into a square.
  let ratio = { w: 1, h: 1 };
  try {
    const { width, height } = await getImageDimensions(dataUrl);
    ratio = nearestAspectRatio(width, height);
  } catch {
    // Fall back to the default square ratio.
  }

  const response = await puter.ai.txt2img(ARCHROOM_RENDER_PROMPT, {
    provider: GEMINI_PROVIDER,
    model: GEMINI_MODEL,
    input_image: base64,
    input_image_mime_type: mimeType,
    ratio,
  } as any);

  const src = (response as HTMLImageElement | null)?.src ?? null;
  if (!src) return { renderedImage: null };

  // Normalise to a data URL so it can be uploaded without CORS issues.
  const renderedImage = src.startsWith("data:") ? src : await fetchAsDataURL(src);
  return { renderedImage };
};

/** Ask a vision model for a short, human project name based on the plan. */
export const generateProjectName = async (sourceImage: string): Promise<string | null> => {
  try {
    const dataUrl = sourceImage.startsWith("data:") ? sourceImage : await fetchAsDataURL(sourceImage);
    const response = await puter.ai.chat(PROJECT_NAME_PROMPT, dataUrl);
    const text = extractChatText(response?.message?.content);
    const name = text
      .split("\n")[0]
      .replace(/^["'“”\s]+|["'“”\s.]+$/g, "")
      .trim()
      .slice(0, 60);
    return name || null;
  } catch (e) {
    console.error("generateProjectName failed", e);
    return null;
  }
};
