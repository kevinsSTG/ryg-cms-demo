import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// The upload route and the media route, against a throwaway store and a
// temporary media folder.
const mediaDir = mkdtempSync(path.join(tmpdir(), "redtail-media-"));
vi.stubEnv("CONTENT_DATABASE_PATH", ":memory:");
vi.stubEnv("MEDIA_DIRECTORY", mediaDir);

const requireEditor = vi.fn();
vi.mock("@/auth/require-editor", () => ({ requireEditor: () => requireEditor() }));
// The media route waits for a real request; outside Next.js there is none to wait for.
vi.mock("next/server", () => ({ connection: async () => {} }));

const { POST } = await import("./route");
const { GET } = await import("@/app/media/[id]/route");
const { contentStore } = await import("@/content/store");

const ORIGIN = "http://localhost:3101";

/** A browser-like upload request: multipart body with a length, from the admin's origin. */
async function uploadRequest(file: File, fields: Record<string, string> = {}, origin = ORIGIN) {
  const form = new FormData();
  form.set("file", file);
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  const encoded = new Response(form);
  const body = await encoded.arrayBuffer();
  return new Request(`${ORIGIN}/admin/media`, {
    method: "POST",
    body,
    headers: {
      origin,
      host: "localhost:3101",
      "content-type": encoded.headers.get("content-type")!,
      "content-length": String(body.byteLength),
    },
  });
}

const photo = async () =>
  new File(
    [new Uint8Array(await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#2a6" } }).jpeg().toBuffer())],
    "Putting green.jpg",
    { type: "image/jpeg" },
  );

const storedFiles = () => (existsSync(mediaDir) ? readdirSync(mediaDir) : []);

beforeEach(() => {
  requireEditor.mockReset().mockResolvedValue({ id: "demo-editor", name: "Demo editor" });
  rmSync(mediaDir, { recursive: true, force: true });
});

afterAll(() => rmSync(mediaDir, { recursive: true, force: true }));

describe("POST /admin/media", () => {
  it("resizes an image, stores it, records it and returns its summary", async () => {
    const response = await POST(await uploadRequest(await photo()));
    expect(response.status).toBe(201);
    const summary = await response.json();
    expect(summary).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{32}$/),
      name: "Putting green",
      contentType: "image/webp",
      width: 2560,
      height: 1707,
      seed: false,
    });
    expect(storedFiles()).toEqual([`${summary.id}.webp`]);
    expect(await contentStore().getMedia(summary.id)).toMatchObject({ name: "Putting green", width: 2560 });

    // Visitors, the preview and next/image fetch it from /media/<id>.
    const served = await GET(new Request(`${ORIGIN}/media/${summary.id}`), {
      params: Promise.resolve({ id: summary.id }),
    });
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("image/webp");
    expect((await sharp(new Uint8Array(await served.arrayBuffer())).metadata()).width).toBe(2560);
  });

  it("stores a video as uploaded, with the size the browser measured", async () => {
    const bytes = new Uint8Array(64);
    bytes.set(new TextEncoder().encode("ftypisom"), 4);
    const response = await POST(await uploadRequest(new File([bytes], "Hero loop.mp4"), { width: "1280", height: "720" }));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ contentType: "video/mp4", width: 1280, height: 720 });
  });

  it("passes the authorization seam before reading the upload", async () => {
    requireEditor.mockRejectedValue(new Error("Not signed in"));
    await expect(POST(await uploadRequest(await photo()))).rejects.toThrow("Not signed in");
    expect(storedFiles()).toEqual([]);
  });

  it("refuses an upload sent from another site", async () => {
    const response = await POST(await uploadRequest(await photo(), {}, "https://elsewhere.example"));
    expect(response.status).toBe(403);
    expect(storedFiles()).toEqual([]);
  });

  it("refuses a file it does not accept, and stores nothing", async () => {
    const before = (await contentStore().listMedia()).length;
    const response = await POST(await uploadRequest(new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" })));
    expect(response.status).toBe(415);
    expect((await response.json()).error).toMatch(/JPEG, PNG, WebP or AVIF/);
    expect(storedFiles()).toEqual([]);
    expect(await contentStore().listMedia()).toHaveLength(before);
  });
});

describe("GET /media/<id>", () => {
  it("serves seed media, and nothing the media table does not know", async () => {
    const [seed] = await contentStore().listMedia();
    const ok = await GET(new Request(`${ORIGIN}/media/${seed.id}`), { params: Promise.resolve({ id: seed.id }) });
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toBe(seed.contentType);
    await ok.body?.cancel();
    const missing = await GET(new Request(`${ORIGIN}/media/nope`), { params: Promise.resolve({ id: "nope" }) });
    expect(missing.status).toBe(404);
  });
});
