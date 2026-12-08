import { ArrowLeft, Download, Loader2, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ReactCompareSlider, ReactCompareSliderImage } from "react-compare-slider";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import Navbar from "../../components/Navbar";
import Button from "../../components/ui/Button";
import { generate3DView } from "../../lib/ai.action";
import { createProject, deleteProject, getProjectById, renameProject } from "../../lib/puter.action";
import { downloadImage } from "../../lib/utils";

export default function Visualizer() {
  const { id } = useParams();
  const auth = useOutletContext<AuthContext>();
  const navigate = useNavigate();
  const [project, setProject] = useState<DesignItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [deleting, setDeleting] = useState(false);
  const startedFor = useRef<string | null>(null);

  const runGeneration = useCallback(async (item: DesignItem) => {
    setGenerating(true);
    setError(null);
    try {
      const { renderedImage } = await generate3DView({ sourceImage: item.sourceImage });
      if (!renderedImage) throw new Error("The AI did not return an image.");

      // Show the render immediately, then persist it.
      setProject({ ...item, renderedImage });
      const saved = await createProject({ item: { ...item, renderedImage, timestamp: Date.now() } });
      if (saved) setProject(saved);
      else setError("Render created, but saving it failed. You can still export it.");
    } catch (e) {
      console.error(e);
      const message =
        e instanceof Error ? e.message : (e as { message?: string })?.message ?? "Generation failed.";
      setError(message);
    } finally {
      setGenerating(false);
    }
  }, []);

  const startRename = () => {
    if (!project) return;
    setNameDraft(project.name);
    setRenaming(true);
  };

  const commitRename = async () => {
    if (!project || !renaming) return;
    const name = nameDraft.trim();
    setRenaming(false);
    if (!name || name === project.name) return;
    const previous = project.name;
    setProject({ ...project, name });
    const updated = await renameProject(project.id, name);
    if (updated) setProject(updated);
    else {
      setProject({ ...project, name: previous });
      setError("Could not rename this project.");
    }
  };

  const handleDelete = async () => {
    if (!project) return;
    if (!window.confirm(`Delete "${project.name}"? This can't be undone.`)) return;
    setDeleting(true);
    const ok = await deleteProject(project.id);
    setDeleting(false);
    if (ok) navigate("/");
    else setError("Could not delete this project.");
  };

  useEffect(() => {
    if (!id || !auth.isSignedIn) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getProjectById(id).then((p) => {
      if (cancelled) return;
      setProject(p);
      setLoading(false);
      if (p?.sourceImage && !p.renderedImage && startedFor.current !== p.id) {
        startedFor.current = p.id; // guard against StrictMode double-run
        void runGeneration(p);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [id, auth.isSignedIn, runGeneration]);

  return (
    <>
      <Navbar isSignedIn={auth.isSignedIn} username={auth.username} onSignIn={auth.signIn} onSignOut={auth.signOut} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <Link to="/" className="mb-1 inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
              <ArrowLeft className="size-4" /> All projects
            </Link>
            {renaming ? (
              <input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void commitRename();
                  if (e.key === "Escape") setRenaming(false);
                }}
                onBlur={() => void commitRename()}
                className="w-full max-w-sm rounded-md border border-gray-300 px-2 py-1 text-2xl font-bold focus:border-orange-400 focus:outline-none"
              />
            ) : (
              <h1 className="flex items-center gap-2 text-2xl font-bold">
                <span className="truncate">{project?.name ?? "Visualizer"}</span>
                {project && (
                  <button type="button" className="icon-btn" aria-label="Rename project" onClick={startRename}>
                    <Pencil className="size-4" />
                  </button>
                )}
              </h1>
            )}
          </div>
          {project && (
            <div className="flex gap-2">
              {project.renderedImage && (
                <>
                  <Button
                    variant="outline"
                    disabled={generating}
                    onClick={() => runGeneration({ ...project, renderedImage: undefined })}
                  >
                    <RefreshCw className="size-4" /> Regenerate
                  </Button>
                  <Button
                    onClick={() =>
                      downloadImage(project.renderedImage!, `${project.name.replace(/\s+/g, "-")}-3d.png`)
                    }
                  >
                    <Download className="size-4" /> Export
                  </Button>
                </>
              )}
              <Button variant="outline" className="text-red-600" disabled={deleting} onClick={() => void handleDelete()}>
                {deleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Delete
              </Button>
            </div>
          )}
        </div>

        {!auth.isSignedIn ? (
          <p className="text-gray-600">Please log in with Puter to view this project.</p>
        ) : loading ? (
          <p className="flex items-center gap-2 text-gray-500">
            <Loader2 className="size-4 animate-spin" /> Loading project…
          </p>
        ) : !project ? (
          <p className="text-gray-600">Project not found.</p>
        ) : (
          <div className="space-y-4">
            <div className="relative flex items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <div className="relative w-full" style={{ height: "min(72vh, 720px)" }}>
                {project.renderedImage ? (
                  <ReactCompareSlider
                    defaultValue={50}
                    itemOne={
                      <ReactCompareSliderImage
                        src={project.sourceImage}
                        alt="2D floor plan"
                        style={{ objectFit: "contain", objectPosition: "center" }}
                      />
                    }
                    itemTwo={
                      <ReactCompareSliderImage
                        src={project.renderedImage}
                        alt="3D render"
                        style={{ objectFit: "contain", objectPosition: "center" }}
                      />
                    }
                    style={{ width: "100%", height: "100%" }}
                  />
                ) : (
                  <img
                    src={project.sourceImage}
                    alt="2D floor plan"
                    className="h-full w-full object-contain"
                  />
                )}
                {generating && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/70 backdrop-blur-sm">
                    <Loader2 className="size-8 animate-spin text-orange-600" />
                    <p className="font-medium">Generating your 3D render…</p>
                    <p className="text-sm text-gray-600">This can take up to a minute.</p>
                  </div>
                )}
              </div>
            </div>
            {project.renderedImage && (
              <p className="text-center text-sm text-gray-500">Drag the handle to compare the 2D plan with the 3D render.</p>
            )}
            {error && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <span>{error}</span>
                {!project.renderedImage && (
                  <Button size="sm" variant="outline" disabled={generating} onClick={() => runGeneration(project)}>
                    Retry
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </>
  );
}
