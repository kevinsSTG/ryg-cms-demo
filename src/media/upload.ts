import sharp from "sharp";
import { MAX_IMAGE_BYTES, MAX_IMAGE_EDGE, MAX_VIDEO_BYTES, tooLarge, WRONG_FORMAT } from "./limits";

// Turns an uploaded file into what media storage keeps. The format is decided
// from the bytes, never from the browser's claim or the file name.
//
// Images are turned upright, scaled down to fit MAX_IMAGE_EDGE, stripped of
// metadata (camera details, GPS) and re-encoded as WebP; the stored width and
// height are those of the result. Videos are stored exactly as uploaded:
// there is no transcoding, so their width and height are what the editor's
// browser measured (0 if it could not), used only for display in the admin.

export type ProcessedUpload = {
  name: string;
  contentType: string;
  width: number;
  height: number;
  bytes: Uint8Array;
};

export type UploadResult = { ok: true; upload: ProcessedUpload } | { ok: false; status: 413 | 415; error: string };

/** WebP quality for re-encoded images; next/image re-encodes again for each display size. */
const WEBP_QUALITY = 85;

const IMAGE_FORMATS = new Set(["jpeg", "png", "webp"]);

export async function processUpload(file: {
  name: string;
  bytes: Uint8Array;
  /** The video's size as measured by the editor's browser, ignored for images. */
  width?: unknown;
  height?: unknown;
}): Promise<UploadResult> {
  const name = displayName(file.name);
  const video = videoType(file.bytes);
  if (video) {
    if (file.bytes.length > MAX_VIDEO_BYTES) return { ok: false, status: 413, error: tooLarge("video") };
    return {
      ok: true,
      upload: { name, contentType: video, width: dimension(file.width), height: dimension(file.height), bytes: file.bytes },
    };
  }

  if (file.bytes.length > MAX_IMAGE_BYTES) return { ok: false, status: 413, error: tooLarge("image") };
  const refused = { ok: false, status: 415, error: WRONG_FORMAT.any } as const;
  try {
    const { format, compression } = await sharp(file.bytes).metadata();
    const isAvif = format === "heif" && compression === "av1";
    if (!IMAGE_FORMATS.has(format) && !isAvif) return refused;
    const { data, info } = await sharp(file.bytes, { failOn: "error" })
      .rotate()
      .resize({ width: MAX_IMAGE_EDGE, height: MAX_IMAGE_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer({ resolveWithObject: true });
    return {
      ok: true,
      upload: { name, contentType: "image/webp", width: info.width, height: info.height, bytes: new Uint8Array(data) },
    };
  } catch {
    // Not an image sharp can read: some other file, or a damaged one.
    return refused;
  }
}

/** MP4 (an ISO media file, but not a QuickTime movie) or WebM, from the file's first bytes. */
function videoType(bytes: Uint8Array): "video/mp4" | "video/webm" | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes.length >= 12 && ascii(4, 8) === "ftyp" && ascii(8, 12) !== "qt  ") return "video/mp4";
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return "video/webm";
  }
  return null;
}

/** A pixel size the browser reported, or 0 when it is missing or unbelievable. */
function dimension(value: unknown): number {
  const n = typeof value === "string" ? Number(value) : typeof value === "number" ? value : NaN;
  return Number.isInteger(n) && n > 0 && n <= 16384 ? n : 0;
}

const NAME_MAX = 100;

/** What the admin calls the media: the file name without its extension. */
export function displayName(fileName: string): string {
  const base = fileName.replace(/\.[^./\\]+$/, "").replace(/[\s_]+/g, " ").trim();
  return base.slice(0, NAME_MAX).trim() || "Untitled";
}
