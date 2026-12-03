import { checkFile, type MediaKind } from "@/media/limits";
import type { MediaSummary } from "@/media/summary";

/** Where the admin sends uploads: src/app/admin/media/route.ts. */
const UPLOAD_URL = "/admin/media";

/**
 * Uploads a file for a slot that takes `kind`, and returns the new media.
 * Throws an Error whose message can be shown to the editor.
 */
export async function uploadMedia(file: File, kind: MediaKind): Promise<MediaSummary> {
  const problem = checkFile(file, kind);
  if (problem) throw new Error(problem);

  const form = new FormData();
  form.set("file", file);
  if (kind === "video") {
    // The server stores video as uploaded and cannot measure it; the browser can.
    const size = await measureVideo(file);
    if (size) {
      form.set("width", String(size.width));
      form.set("height", String(size.height));
    }
  }

  let response: Response;
  try {
    response = await fetch(UPLOAD_URL, { method: "POST", body: form });
  } catch {
    throw new Error("The server could not be reached.");
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof body === "object" && body !== null && "error" in body ? String(body.error) : null;
    throw new Error(message ?? `The upload failed (${response.status}).`);
  }
  return body as MediaSummary;
}

/** The video's width and height in pixels, or null if the browser cannot read it in time. */
function measureVideo(file: File): Promise<{ width: number; height: number } | null> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  return new Promise((resolve) => {
    const done = (size: { width: number; height: number } | null) => {
      clearTimeout(timer);
      video.removeAttribute("src");
      URL.revokeObjectURL(url);
      resolve(size);
    };
    const timer = setTimeout(() => done(null), 5000);
    video.onloadedmetadata = () => done({ width: video.videoWidth, height: video.videoHeight });
    video.onerror = () => done(null);
    video.src = url;
  });
}
