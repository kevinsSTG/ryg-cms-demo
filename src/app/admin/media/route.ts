import { randomBytes } from "node:crypto";
import { requireEditor } from "@/auth/require-editor";
import { isSameOrigin } from "@/auth/same-origin";
import { contentStore } from "@/content/store";
import { MAX_UPLOAD_REQUEST_BYTES } from "@/media/limits";
import { removeMediaFile, saveMediaFile } from "@/media/storage";
import { summarizeMedia } from "@/media/summary";
import { processUpload } from "@/media/upload";

// Uploads media: POST multipart/form-data with a `file`, and for a video the
// `width` and `height` the browser measured. Answers 201 with the new
// media's summary, or an error status with { error }.
//
// A route handler, not a server function: server functions accept 1 MB per
// request by default, too little for photos and video. Like every write it
// passes the authorization seam itself (ADR-0005), and it checks the origin,
// which Next.js does for server functions but not for route handlers.

export async function POST(request: Request) {
  await requireEditor();
  if (!isSameOrigin(request)) return error(403, "Uploads must come from the admin.");

  const length = Number(request.headers.get("content-length"));
  if (!Number.isFinite(length) || length <= 0) return error(411, "The upload has no length.");
  if (length > MAX_UPLOAD_REQUEST_BYTES) return error(413, "The file is too large.");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return error(400, "The upload could not be read.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return error(400, "No file was sent.");

  const result = await processUpload({
    name: file.name,
    bytes: new Uint8Array(await file.arrayBuffer()),
    width: form.get("width"),
    height: form.get("height"),
  });
  if (!result.ok) return error(result.status, result.error);

  const { upload } = result;
  const id = randomBytes(16).toString("hex");
  await saveMediaFile(id, upload.contentType, upload.bytes);
  try {
    const media = await contentStore().addMedia({
      id,
      name: upload.name,
      contentType: upload.contentType,
      width: upload.width,
      height: upload.height,
      byteSize: upload.bytes.length,
    });
    return Response.json(summarizeMedia(media), { status: 201 });
  } catch (cause) {
    await removeMediaFile(id, upload.contentType);
    throw cause;
  }
}

function error(status: number, message: string) {
  return Response.json({ error: message }, { status });
}
