import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ByteRange } from "./range";

// The only code that touches media files (ADR-0006). Seed media is checked
// into the repo under seed/media/; uploads are written to data/media/ (or the
// folder named by MEDIA_DIRECTORY), next to the database and, like it, not in
// git. Azure Blob Storage replaces both folders before production. The media
// table in the content store says which files exist and what they are.
//
// The upload folder is only known at run time, so its file accesses carry
// turbopackIgnore comments: uploads are data, not part of the build output,
// and without them the build traces the whole project into the server bundle.

const SEED_DIR = path.join(process.cwd(), "seed", "media");

const uploadDir = () => process.env.MEDIA_DIRECTORY || path.join(process.cwd(), "data", "media");

const ID_PATTERN = /^[a-z0-9-]{1,64}$/;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

export type MediaFile = {
  size: number;
  contentType: string;
  stream(range?: ByteRange): ReadableStream<Uint8Array>;
};

function fileName(id: string, contentType: string): string {
  const extension = EXTENSIONS[contentType];
  if (!ID_PATTERN.test(id) || !extension) throw new Error(`No media file for ${id} (${contentType})`);
  return id + extension;
}

/** Opens the file for media `id`, an upload or seed media, or returns null if there is none. */
export async function openMedia(id: string, contentType: string): Promise<MediaFile | null> {
  if (!ID_PATTERN.test(id) || !EXTENSIONS[contentType]) return null;
  const name = fileName(id, contentType);
  for (const dir of [uploadDir(), SEED_DIR]) {
    const file = path.join(/*turbopackIgnore: true*/ dir, name);
    try {
      const { size } = await stat(/*turbopackIgnore: true*/ file);
      return {
        size,
        contentType,
        stream: (range) => readStream(file, range),
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return null;
}

/**
 * The file's bytes as a web stream that stops reading when it is cancelled.
 * Browsers often cancel media requests (a video seeking, a thumbnail that
 * only needed metadata); Node's Readable.toWeb then keeps enqueueing into the
 * closed stream and throws an uncaught ERR_INVALID_STATE.
 */
function readStream(file: string, range?: ByteRange): ReadableStream<Uint8Array> {
  const source = createReadStream(/*turbopackIgnore: true*/ file, range);
  let done = false;
  return new ReadableStream<Uint8Array>({
    start(controller) {
      source.on("data", (chunk) => {
        if (done) return;
        controller.enqueue(typeof chunk === "string" ? new TextEncoder().encode(chunk) : new Uint8Array(chunk));
        if ((controller.desiredSize ?? 0) <= 0) source.pause();
      });
      source.on("end", () => {
        if (done) return;
        done = true;
        controller.close();
      });
      source.on("error", (error) => {
        if (done) return;
        done = true;
        controller.error(error);
      });
    },
    pull() {
      source.resume();
    },
    cancel() {
      done = true;
      source.destroy();
    },
  });
}

/** Writes an uploaded file. Never overwrites: a media id always names the same bytes. */
export async function saveMediaFile(id: string, contentType: string, bytes: Uint8Array): Promise<void> {
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ dir, fileName(id, contentType)), bytes, { flag: "wx" });
}

/** Removes an uploaded file. Seed media is never removed. */
export async function removeMediaFile(id: string, contentType: string): Promise<void> {
  await rm(path.join(/*turbopackIgnore: true*/ uploadDir(), fileName(id, contentType)), { force: true });
}
