// Puter Serverless Worker — deploy this file to Puter and put the resulting
// https://<name>.puter.work URL in VITE_PUTER_WORKER_URL.
//
//   puter.workers.create("archroom-worker", "lib/puter.worker.js")

const PROJECT_PREFIX = "archroom_project_";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const requireUser = async (user) => {
  try {
    return await user.puter.getUser();
  } catch {
    return null;
  }
};

router.post("/api/projects/save", async ({ request, user }) => {
  try {
    const authed = await requireUser(user);
    if (!authed) return json({ error: "Authentication failed" }, 401);

    const body = await request.json();
    const project = body?.project;
    if (!project?.id || !project?.sourceImage) {
      return json({ error: "Project ID and source image are required" }, 400);
    }

    const payload = {
      ...project,
      updatedAt: new Date().toISOString(),
    };

    await user.puter.kv.set(`${PROJECT_PREFIX}${project.id}`, payload);
    return json({ saved: true, id: project.id, project: payload });
  } catch (e) {
    return json({ error: "Failed to save project", message: String(e?.message ?? e) }, 500);
  }
});

router.get("/api/projects/list", async ({ user }) => {
  try {
    const authed = await requireUser(user);
    if (!authed) return json({ error: "Authentication failed" }, 401);

    const entries = await user.puter.kv.list(PROJECT_PREFIX, true);
    const projects = (entries ?? [])
      .map((entry) => entry?.value ?? entry)
      .filter((p) => p && typeof p === "object" && p.id)
      .map((p) => ({ ...p, isPublic: p.isPublic ?? false }));

    return json({ projects });
  } catch (e) {
    return json({ error: "Failed to list projects", message: String(e?.message ?? e) }, 500);
  }
});

router.get("/api/projects/get", async ({ request, user }) => {
  try {
    const authed = await requireUser(user);
    if (!authed) return json({ error: "Authentication failed" }, 401);

    const id = new URL(request.url).searchParams.get("id");
    if (!id) return json({ error: "Project ID is required" }, 400);

    const project = await user.puter.kv.get(`${PROJECT_PREFIX}${id}`);
    if (!project) return json({ error: "Project not found" }, 404);

    return json({ project });
  } catch (e) {
    return json({ error: "Failed to get project", message: String(e?.message ?? e) }, 500);
  }
});

const MUTABLE_FIELDS = ["name", "isPublic"];

router.post("/api/projects/update", async ({ request, user }) => {
  try {
    const authed = await requireUser(user);
    if (!authed) return json({ error: "Authentication failed" }, 401);

    const body = await request.json();
    const id = body?.id;
    const updates = body?.updates;
    if (!id || !updates || typeof updates !== "object") {
      return json({ error: "Project ID and updates are required" }, 400);
    }

    const key = `${PROJECT_PREFIX}${id}`;
    const existing = await user.puter.kv.get(key);
    if (!existing) return json({ error: "Project not found" }, 404);

    const patch = {};
    for (const field of MUTABLE_FIELDS) {
      if (field in updates) patch[field] = updates[field];
    }

    const project = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    await user.puter.kv.set(key, project);
    return json({ updated: true, project });
  } catch (e) {
    return json({ error: "Failed to update project", message: String(e?.message ?? e) }, 500);
  }
});

router.post("/api/projects/delete", async ({ request, user }) => {
  try {
    const authed = await requireUser(user);
    if (!authed) return json({ error: "Authentication failed" }, 401);

    const body = await request.json();
    const id = body?.id;
    if (!id) return json({ error: "Project ID is required" }, 400);

    await user.puter.kv.del(`${PROJECT_PREFIX}${id}`);

    // Best-effort cleanup of the project's hosted images.
    try {
      await user.puter.fs.delete(`projects/${id}`, { recursive: true });
    } catch {
      // Ignore — the record is already gone.
    }

    return json({ deleted: true, id });
  } catch (e) {
    return json({ error: "Failed to delete project", message: String(e?.message ?? e) }, 500);
  }
});
