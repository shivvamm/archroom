import { Loader2, Pencil, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ReactCompareSlider, ReactCompareSliderImage } from "react-compare-slider";
import { useNavigate, useOutletContext } from "react-router";
import Navbar from "../../components/Navbar";
import Upload from "../../components/Upload";
import { generateProjectName } from "../../lib/ai.action";
import { SAMPLE_PROJECTS } from "../../lib/constants";
import { createProject, deleteProject, getProjects, renameProject } from "../../lib/puter.action";
import { generateId } from "../../lib/utils";

export default function Home() {
  const auth = useOutletContext<AuthContext>();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<DesignItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.isSignedIn) {
      setProjects([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getProjects()
      .then((p) => !cancelled && setProjects(p))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [auth.isSignedIn]);

  const handleUploadComplete = async (base64Image: string) => {
    setError(null);
    setSaving(true);
    const id = generateId();
    const suggestedName = await generateProjectName(base64Image);
    const saved = await createProject({
      item: {
        id,
        name: suggestedName ?? `Residence ${id}`,
        sourceImage: base64Image,
        timestamp: Date.now(),
        ownerId: auth.userId,
      },
    });
    setSaving(false);
    if (!saved) {
      setError("Could not save your project. Check that the worker URL is configured and try again.");
      return;
    }
    navigate(`/visualizer/${id}`);
  };

  const startRename = (project: DesignItem) => {
    setEditingId(project.id);
    setDraftName(project.name);
  };

  const commitRename = async (project: DesignItem) => {
    if (editingId !== project.id) return;
    const name = draftName.trim();
    setEditingId(null);
    if (!name || name === project.name) return;
    setProjects((prev) => prev.map((p) => (p.id === project.id ? { ...p, name } : p)));
    const updated = await renameProject(project.id, name);
    if (!updated) {
      setProjects((prev) => prev.map((p) => (p.id === project.id ? { ...p, name: project.name } : p)));
      setError("Could not rename that project.");
    }
  };

  const handleDelete = async (project: DesignItem) => {
    if (!window.confirm(`Delete "${project.name}"? This can't be undone.`)) return;
    setBusyId(project.id);
    const ok = await deleteProject(project.id);
    setBusyId(null);
    if (ok) setProjects((prev) => prev.filter((p) => p.id !== project.id));
    else setError("Could not delete that project.");
  };

  return (
    <>
      <Navbar
        isSignedIn={auth.isSignedIn}
        username={auth.username}
        onSignIn={auth.signIn}
        onSignOut={auth.signOut}
      />
      <main className="mx-auto max-w-6xl px-4 py-12">
        <section className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Turn flat floor plans into <span className="text-orange-600">3D renders</span>
          </h1>
          <p className="mt-4 text-lg text-gray-600">
            Upload a 2D architectural plan and Archroom generates a photorealistic top-down interior view in seconds.
          </p>
          <div className="mt-8">
            <Upload onComplete={handleUploadComplete} disabled={!auth.isSignedIn || saving} />
            {saving && (
              <p className="mt-3 flex items-center justify-center gap-2 text-sm text-gray-600">
                <Loader2 className="size-4 animate-spin" /> Analyzing your floor plan and saving…
              </p>
            )}
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          </div>
        </section>

        {!auth.isSignedIn && (
          <section className="mt-16">
            <h2 className="text-center text-xl font-semibold">See how it works</h2>
            <p className="mx-auto mt-2 max-w-xl text-center text-gray-600">
              Upload your floor plan and Archroom renders a matching top-down 3D interior. Drag any example to compare
              the 2D plan with its 3D render, then log in to make your own.
            </p>
            <div className="project-grid mt-6">
              {SAMPLE_PROJECTS.map((sample) => (
                <div key={sample.id} className="project-card">
                  <div className="relative aspect-square w-full bg-gray-100">
                    <ReactCompareSlider
                      defaultValue={50}
                      itemOne={
                        <ReactCompareSliderImage
                          src={sample.planImage}
                          alt={`${sample.name} 2D floor plan`}
                          style={{ objectFit: "contain", objectPosition: "center" }}
                        />
                      }
                      itemTwo={
                        <ReactCompareSliderImage
                          src={sample.renderImage}
                          alt={`${sample.name} 3D render`}
                          style={{ objectFit: "contain", objectPosition: "center" }}
                        />
                      }
                      style={{ width: "100%", height: "100%" }}
                    />
                  </div>
                  <div className="project-card__body">
                    <p className="project-card__name">{sample.name}</p>
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs text-orange-700">
                      Example
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {auth.isSignedIn && (
          <section className="mt-16">
            <h2 className="mb-4 text-xl font-semibold">Your projects</h2>
            {loading ? (
              <p className="flex items-center gap-2 text-gray-500">
                <Loader2 className="size-4 animate-spin" /> Loading…
              </p>
            ) : projects.length === 0 ? (
              <p className="text-gray-500">No projects yet — upload a floor plan to get started.</p>
            ) : (
              <div className="project-grid">
                {projects.map((p) => (
                  <div key={p.id} className="project-card">
                    <button
                      type="button"
                      className="project-card__open"
                      onClick={() => navigate(`/visualizer/${p.id}`)}
                    >
                      <img
                        className="project-card__img"
                        src={p.renderedImage || p.sourceImage}
                        alt={p.name}
                        loading="lazy"
                      />
                    </button>
                    <div className="project-card__body">
                      <div className="min-w-0 flex-1">
                        {editingId === p.id ? (
                          <input
                            autoFocus
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") void commitRename(p);
                              if (e.key === "Escape") setEditingId(null);
                            }}
                            onBlur={() => void commitRename(p)}
                            className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-orange-400 focus:outline-none"
                          />
                        ) : (
                          <>
                            <p className="project-card__name">{p.name}</p>
                            <p className="text-xs text-gray-500">{new Date(p.timestamp).toLocaleDateString()}</p>
                          </>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs ${
                            p.renderedImage ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {p.renderedImage ? "Rendered" : "Plan only"}
                        </span>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label="Rename project"
                          onClick={() => startRename(p)}
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          aria-label="Delete project"
                          disabled={busyId === p.id}
                          onClick={() => void handleDelete(p)}
                        >
                          {busyId === p.id ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Trash2 className="size-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </>
  );
}
