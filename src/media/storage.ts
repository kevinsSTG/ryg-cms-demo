import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import type { ByteRange } from "./range";

// The only code that touches media files (ADR-0006). For now it serves the
// seed media checked into the repo; uploads and a media table arrive in build
// step 5, and Azure Blob Storage replaces the folder before production.

const MEDIA_DIR = path.join(process.cwd(), "seed", "media");

const ID_PATTERN = /^[a-z0-9-]{1,64}$/;

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

export type MediaFile = {
  size: number;
  contentType: string;
  stream(range?: ByteRange): ReadableStream<Uint8Array>;
};

export async function openMedia(id: string): Promise<MediaFile | null> {
  if (!ID_PATTERN.test(id)) return null;
  const name = (await readdir(MEDIA_DIR)).find((file) => path.parse(file).name === id);
  if (!name) return null;
  const contentType = CONTENT_TYPES[path.extname(name).toLowerCase()];
  if (!contentType) return null;

  const file = path.join(MEDIA_DIR, name);
  const { size } = await stat(file);
  return {
    size,
    contentType,
    stream: (range) => Readable.toWeb(createReadStream(file, range)) as unknown as ReadableStream<Uint8Array>,
  };
}
