import puter from "@heyputer/puter.js";
import { HOSTING_CONFIG_KEY } from "./constants";
import {
  buildFsPath,
  buildHostedUrl,
  dataUrlToBlob,
  getExtensionFromMime,
  getMimeFromDataUrl,
  isDataUrl,
  isHostedUrl,
  randomSlug,
  toPngBlob,
} from "./utils";

export const getOrCreateHostingConfig = async (): Promise<HostingConfig> => {
  const existing = (await puter.kv.get(HOSTING_CONFIG_KEY)) as StoredHostingConfig | null;
  if (existing?.subdomain) return { subdomain: existing.subdomain };

  const subdomain = randomSlug();
  try {
    await puter.hosting.create(subdomain, ".");
  } catch (e) {
    console.error("Failed to create hosting subdomain", e);
    throw e;
  }
  await puter.kv.set(HOSTING_CONFIG_KEY, { subdomain } satisfies StoredHostingConfig);
  return { subdomain };
};

/**
 * Uploads an image to Puter FS and returns its permanent public URL.
 * Already-hosted http(s) URLs are returned unchanged.
 */
export const uploadImageToHosting = async (params: {
  hosting: HostingConfig;
  projectId: string;
  kind: "source" | "rendered";
  image: string; // data URL or http(s) URL
}): Promise<HostedAsset | null> => {
  const { hosting, projectId, kind, image } = params;
  if (!image) return null;
  if (isHostedUrl(image) && !isDataUrl(image) && image.includes(`${hosting.subdomain}.puter.site`)) {
    return { url: image };
  }

  let blob: Blob;
  let ext: string;
  if (kind === "rendered") {
    blob = await toPngBlob(image);
    ext = "png";
  } else {
    blob = isDataUrl(image) ? await dataUrlToBlob(image) : await (await fetch(image)).blob();
    ext = getExtensionFromMime(isDataUrl(image) ? getMimeFromDataUrl(image) : blob.type);
  }

  const path = buildFsPath(projectId, kind, ext);
  const dir = path.slice(0, path.lastIndexOf("/"));
  await puter.fs.mkdir(dir, { createMissingParents: true, dedupeName: false }).catch(() => {});
  await puter.fs.write(path, blob, { createMissingParents: true, overwrite: true });

  // Cache-bust so a re-render at the same path isn't served stale.
  return { url: `${buildHostedUrl(hosting.subdomain, path)}?v=${Date.now()}` };
};
