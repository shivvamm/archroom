import puter from "@heyputer/puter.js";
import { PUTER_WORKER_URL } from "./constants";
import { getOrCreateHostingConfig, uploadImageToHosting } from "./puter.hosting";

export const signIn = async (): Promise<boolean> => {
  try {
    await puter.auth.signIn();
    return true;
  } catch {
    return false;
  }
};

export const signOut = async (): Promise<boolean> => {
  try {
    await puter.auth.signOut();
    return true;
  } catch {
    return false;
  }
};

export const getCurrentUser = async (): Promise<{ username: string; uuid: string } | null> => {
  try {
    if (!puter.auth.isSignedIn()) return null;
    const u = await puter.auth.getUser();
    return u ? { username: u.username, uuid: u.uuid } : null;
  } catch {
    return null;
  }
};

const callWorker = async <T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> => {
  if (!PUTER_WORKER_URL) throw new Error("VITE_PUTER_WORKER_URL is not set");
  const res = await puter.workers.exec(`${PUTER_WORKER_URL}${path}`, {
    method: init?.method ?? "GET",
    headers: { "Content-Type": "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  if (!res.ok) throw new Error(`Worker request failed (${res.status})`);
  return (await res.json()) as T;
};

/**
 * Uploads any non-hosted images in `item` to Puter hosting, then persists
 * the project record via the worker. Returns the saved record.
 */
export const createProject = async ({ item }: CreateProjectParams): Promise<DesignItem | null> => {
  try {
    const hosting = await getOrCreateHostingConfig();

    const [source, rendered] = await Promise.all([
      uploadImageToHosting({ hosting, projectId: item.id, kind: "source", image: item.sourceImage }),
      item.renderedImage
        ? uploadImageToHosting({ hosting, projectId: item.id, kind: "rendered", image: item.renderedImage })
        : Promise.resolve(null),
    ]);

    if (!source?.url) throw new Error("Failed to host source image");

    const user = await getCurrentUser();
    const project: DesignItem = {
      ...item,
      sourceImage: source.url,
      renderedImage: rendered?.url ?? item.renderedImage,
      ownerId: item.ownerId ?? user?.uuid ?? null,
    };

    const data = await callWorker<{ saved: boolean; project: DesignItem }>("/api/projects/save", {
      method: "POST",
      body: { project },
    });
    return data.project ?? project;
  } catch (e) {
    console.error("createProject failed", e);
    return null;
  }
};

export const getProjects = async (): Promise<DesignItem[]> => {
  try {
    const data = await callWorker<{ projects: DesignItem[] }>("/api/projects/list");
    return (data.projects ?? []).sort((a, b) => b.timestamp - a.timestamp);
  } catch (e) {
    console.error("getProjects failed", e);
    return [];
  }
};

export const getProjectById = async (id: string): Promise<DesignItem | null> => {
  try {
    const data = await callWorker<{ project: DesignItem | null }>(
      `/api/projects/get?id=${encodeURIComponent(id)}`,
    );
    return data.project ?? null;
  } catch (e) {
    console.error("getProjectById failed", e);
    return null;
  }
};

export const renameProject = async (id: string, name: string): Promise<DesignItem | null> => {
  try {
    const data = await callWorker<{ project: DesignItem }>("/api/projects/update", {
      method: "POST",
      body: { id, updates: { name } },
    });
    return data.project ?? null;
  } catch (e) {
    console.error("renameProject failed", e);
    return null;
  }
};

export const deleteProject = async (id: string): Promise<boolean> => {
  try {
    await callWorker("/api/projects/delete", { method: "POST", body: { id } });
    return true;
  } catch (e) {
    console.error("deleteProject failed", e);
    return false;
  }
};
