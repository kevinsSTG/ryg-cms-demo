import { parseRange } from "@/media/range";
import { openMedia } from "@/media/storage";

export async function GET(request: Request, ctx: RouteContext<"/media/[id]">) {
  const { id } = await ctx.params;
  const media = await openMedia(id);
  if (!media) return new Response("Not found", { status: 404 });

  const headers = new Headers({
    "Content-Type": media.contentType,
    "Accept-Ranges": "bytes",
    // A media id always names the same bytes; a replaced image gets a new id.
    "Cache-Control": "public, max-age=31536000, immutable",
  });

  const range = parseRange(request.headers.get("range"), media.size);
  if (range === "unsatisfiable") {
    headers.set("Content-Range", `bytes */${media.size}`);
    return new Response(null, { status: 416, headers });
  }
  if (range) {
    headers.set("Content-Range", `bytes ${range.start}-${range.end}/${media.size}`);
    headers.set("Content-Length", String(range.end - range.start + 1));
    return new Response(media.stream(range), { status: 206, headers });
  }
  headers.set("Content-Length", String(media.size));
  return new Response(media.stream(), { headers });
}
