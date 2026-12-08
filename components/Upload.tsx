import { CheckCircle2, UploadCloud } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  PROGRESS_INTERVAL_MS,
  PROGRESS_STEP,
  REDIRECT_DELAY_MS,
} from "../lib/constants";

export default function Upload({ onComplete, disabled = false }: UploadProps) {
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  const process = (file: File) => {
    if (disabled || busy) return;
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setError("Please upload a JPG, PNG or WEBP image.");
      return;
    }
    setError(null);
    setBusy(true);
    setProgress(0);

    const reader = new FileReader();
    let result: string | null = null;
    let readDone = false;

    reader.onload = () => {
      result = reader.result as string;
      readDone = true;
    };
    reader.onerror = () => {
      if (timer.current) clearInterval(timer.current);
      setBusy(false);
      setError("Could not read that file.");
    };
    reader.readAsDataURL(file);

    timer.current = setInterval(() => {
      setProgress((p) => {
        const next = Math.min(p + PROGRESS_STEP, 100);
        if (next >= 100 && readDone && result) {
          if (timer.current) clearInterval(timer.current);
          const data = result;
          setTimeout(() => onComplete(data), REDIRECT_DELAY_MS);
        }
        // Hold at 95% until the file has actually been read.
        return next >= 100 && !readDone ? 95 : next;
      });
    }, PROGRESS_INTERVAL_MS);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) process(file);
  };

  return (
    <div className="upload">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        className={`upload__drop ${dragging ? "is-dragging" : ""} ${disabled ? "is-disabled" : ""}`}
        onClick={() => !disabled && !busy && inputRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !disabled && !busy && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_EXTENSIONS}
          className="hidden"
          disabled={disabled}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) process(f);
            e.target.value = "";
          }}
        />
        {busy ? (
          <>
            {progress >= 100 ? (
              <CheckCircle2 className="size-10 text-green-600" />
            ) : (
              <UploadCloud className="size-10 animate-pulse text-orange-600" />
            )}
            <p className="font-medium">{progress >= 100 ? "Done — opening visualizer…" : "Reading your floor plan…"}</p>
            <div className="upload__bar">
              <span style={{ width: `${progress}%` }} />
            </div>
          </>
        ) : (
          <>
            <UploadCloud className="size-10 text-gray-400" />
            <p className="font-medium">
              {disabled ? "Log in with Puter to upload a floor plan" : "Drop your 2D floor plan here, or click to browse"}
            </p>
            <p className="text-sm text-gray-500">JPG, PNG or WEBP</p>
          </>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
