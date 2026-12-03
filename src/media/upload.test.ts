import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { MAX_IMAGE_EDGE } from "./limits";
import { displayName, processUpload } from "./upload";

const image = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: { r: 40, g: 120, b: 60 } } });

/** The first bytes of an ISO media file of the given brand. */
function isoMedia(brand: string): Uint8Array {
  const bytes = new Uint8Array(64);
  bytes.set([0, 0, 0, 24], 0);
  bytes.set(new TextEncoder().encode(`ftyp${brand}`), 4);
  return bytes;
}

describe("processUpload: images", () => {
  it("scales a large photo down to fit, keeps its proportions, and stores it as WebP", async () => {
    const bytes = new Uint8Array(await image(4000, 3000).jpeg().toBuffer());
    const result = await processUpload({ name: "Range at dusk.jpg", bytes });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.upload).toMatchObject({ name: "Range at dusk", contentType: "image/webp", width: MAX_IMAGE_EDGE, height: 1920 });
    const stored = await sharp(result.upload.bytes).metadata();
    expect([stored.format, stored.width, stored.height]).toEqual(["webp", MAX_IMAGE_EDGE, 1920]);
  });

  it("never scales a small image up", async () => {
    const bytes = new Uint8Array(await image(120, 80).png().toBuffer());
    const result = await processUpload({ name: "small.png", bytes });
    expect(result).toMatchObject({ ok: true, upload: { width: 120, height: 80 } });
  });

  it("turns a photo upright from its camera orientation and drops its metadata", async () => {
    const bytes = new Uint8Array(await image(200, 100).jpeg().withMetadata({ orientation: 6 }).toBuffer());
    const result = await processUpload({ name: "phone.jpg", bytes });
    expect(result).toMatchObject({ ok: true, upload: { width: 100, height: 200 } });
    if (!result.ok) return;
    const stored = await sharp(result.upload.bytes).metadata();
    expect(stored.exif).toBeUndefined();
    expect(stored.orientation).toBeUndefined();
  });

  it("decides by the bytes, not the file name", async () => {
    const bytes = new Uint8Array(await image(50, 50).png().toBuffer());
    expect(await processUpload({ name: "looks-like.mp4", bytes })).toMatchObject({
      ok: true,
      upload: { contentType: "image/webp" },
    });
  });

  it("refuses a file that is neither an image nor a video it accepts", async () => {
    const text = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>");
    expect(await processUpload({ name: "logo.svg", bytes: text })).toMatchObject({ ok: false, status: 415 });
    const gif = new Uint8Array(await image(10, 10).gif().toBuffer());
    expect(await processUpload({ name: "anim.gif", bytes: gif })).toMatchObject({ ok: false, status: 415 });
  });
});

describe("processUpload: videos", () => {
  it("stores an MP4 or WebM as uploaded, with the size the browser measured", async () => {
    const mp4 = isoMedia("isom");
    const result = await processUpload({ name: "hero.mp4", bytes: mp4, width: "1920", height: "1080" });
    expect(result).toEqual({
      ok: true,
      upload: { name: "hero", contentType: "video/mp4", width: 1920, height: 1080, bytes: mp4 },
    });
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0]);
    expect(await processUpload({ name: "loop.webm", bytes: webm })).toMatchObject({
      ok: true,
      upload: { contentType: "video/webm", width: 0, height: 0 },
    });
  });

  it("ignores a measured size that is not believable", async () => {
    const result = await processUpload({ name: "a.mp4", bytes: isoMedia("mp42"), width: "-5", height: "1e9" });
    expect(result).toMatchObject({ ok: true, upload: { width: 0, height: 0 } });
  });

  it("refuses a QuickTime movie, which not every browser plays", async () => {
    expect(await processUpload({ name: "clip.mov", bytes: isoMedia("qt  ") })).toMatchObject({ ok: false, status: 415 });
  });
});

describe("displayName", () => {
  it("drops the extension and tidies the file name", () => {
    expect(displayName("IMG_2041.JPG")).toBe("IMG 2041");
    expect(displayName("  pro shop  .webp")).toBe("pro shop");
    expect(displayName(".jpg")).toBe("Untitled");
    expect(displayName("x".repeat(300) + ".png")).toHaveLength(100);
  });
});
