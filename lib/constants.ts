export const PUTER_WORKER_URL: string = import.meta.env.VITE_PUTER_WORKER_URL || "";

// Storage paths / keys
export const STORAGE_PATHS = {
  ROOT: "projects",
  SOURCE: "source",
  RENDERED: "rendered",
} as const;

export const HOSTING_CONFIG_KEY = "archroom_hosting_config";
export const PROJECT_KEY_PREFIX = "archroom_project_";

// Upload progress animation
export const PROGRESS_INTERVAL_MS = 100;
export const PROGRESS_STEP = 5;
export const REDIRECT_DELAY_MS = 400;

// Uploads
export const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const ALLOWED_EXTENSIONS = ".jpg,.jpeg,.png,.webp";

// AI
export const GEMINI_PROVIDER = "gemini";
export const GEMINI_MODEL = "gemini-3.1-flash-image";

// Aspect ratios (w:h) supported by the image model. The floor plan's own ratio
// is snapped to the nearest of these so the render matches the plan's shape.
export const RENDER_ASPECT_RATIOS: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [4, 3],
  [3, 4],
  [3, 2],
  [2, 3],
  [16, 9],
  [9, 16],
  [5, 4],
  [4, 5],
  [21, 9],
];
export const DEFAULT_RENDER_RATIO = { w: 1, h: 1 };

export const PROJECT_NAME_PROMPT = `You are naming an architecture project from its 2D floor plan.
Reply with ONLY a short, appealing project name of 2 to 4 words (for example "Riverside Loft" or "Compact Family Home").
Do not include quotes, punctuation, prefixes like "Project:" or any explanation.`;

export const ARCHROOM_RENDER_PROMPT = `TASK: Convert the provided 2D architectural floor plan into a photorealistic, top-down 3D interior architectural render.

STRICT RULES:
1. Remove ALL text, labels, room names, dimensions, arrows, scale bars and annotations from the output. The result must contain no writing of any kind.
2. Keep the geometry EXACTLY as in the plan: every wall, door opening and window must stay in the same position and keep the same size and proportions. Do not shift, resize, add or remove walls, doors or windows.
3. Interpret the 2D symbols and furnish each room appropriately and cleanly (beds, sofas, tables, kitchen counters, bathroom fixtures, etc.) based on what the symbols indicate.
4. Use realistic materials: wood or tile floors, painted walls, believable textures.
5. Use bright, neutral, even lighting with soft shadows.
6. Camera: strictly top-down (bird's-eye) view looking straight down at the whole plan, with the entire layout visible and centered.
7. Output a single clean image with no borders, watermarks or UI elements.`;

// Sample projects shown on the home page to signed-out visitors.
export interface SampleProject {
  id: string;
  name: string;
  planImage: string;
  renderImage: string;
}

export const SAMPLE_PROJECTS: SampleProject[] = [
  {
    id: "sample-loft",
    name: "Riverside Loft",
    planImage: "/samples/riverside-loft-plan.jpg",
    renderImage: "/samples/riverside-loft-render.jpg",
  },
  {
    id: "sample-family-home",
    name: "Compact Family Home",
    planImage: "/samples/compact-family-home-plan.jpg",
    renderImage: "/samples/compact-family-home-render.jpg",
  },
  {
    id: "sample-studio",
    name: "Urban Studio",
    planImage: "/samples/urban-studio-plan.jpg",
    renderImage: "/samples/urban-studio-render.jpg",
  },
];
