// What an upload may be. Shared by the admin, which refuses a file early so
// the editor does not wait for a doomed upload, and the upload route, which
// decides from the file's bytes, not from what the browser says it is.
// Safe to import from client components.

export type MediaKind = "image" | "video";

/** Images are re-encoded on upload (see upload.ts); these are the formats accepted. */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;

/** Videos are stored exactly as uploaded, so only formats browsers play are accepted. */
export const VIDEO_TYPES = ["video/mp4", "video/webm"] as const;

export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

/** Room for the multipart envelope around the largest file. */
export const MAX_UPLOAD_REQUEST_BYTES = MAX_VIDEO_BYTES + 1024 * 1024;

/** Uploaded images are scaled down, never up, to fit this many pixels on their longer side. */
export const MAX_IMAGE_EDGE = 2560;

/** What a file input offers to choose, per kind. */
export const ACCEPT: Record<MediaKind, string> = {
  image: IMAGE_TYPES.join(","),
  video: VIDEO_TYPES.join(","),
};

export const WRONG_FORMAT = {
  image: "Use a JPEG, PNG, WebP or AVIF image.",
  video: "Use an MP4 or WebM video.",
  any: "Use a JPEG, PNG, WebP or AVIF image, or an MP4 or WebM video.",
} as const;

export function mediaKind(contentType: string): MediaKind | null {
  if ((IMAGE_TYPES as readonly string[]).includes(contentType)) return "image";
  if ((VIDEO_TYPES as readonly string[]).includes(contentType)) return "video";
  return null;
}

const megabytes = (bytes: number) => `${Math.round(bytes / (1024 * 1024))} MB`;

export function tooLarge(kind: MediaKind): string {
  return kind === "image"
    ? `Images can be up to ${megabytes(MAX_IMAGE_BYTES)}.`
    : `Videos can be up to ${megabytes(MAX_VIDEO_BYTES)}.`;
}

/**
 * Why a file chosen for a `kind` slot will be refused, or null if it may be
 * uploaded. Only a first check: the upload route looks at the bytes.
 */
export function checkFile(file: { type: string; size: number }, kind: MediaKind): string | null {
  if (mediaKind(file.type) !== kind) return WRONG_FORMAT[kind];
  if (file.size > (kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES)) return tooLarge(kind);
  if (file.size === 0) return "The file is empty.";
  return null;
}
