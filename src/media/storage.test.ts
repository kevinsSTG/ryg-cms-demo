import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";

const mediaDir = mkdtempSync(path.join(tmpdir(), "redtail-media-"));
vi.stubEnv("MEDIA_DIRECTORY", mediaDir);
afterAll(() => rmSync(mediaDir, { recursive: true, force: true }));

const { openMedia, removeMediaFile, saveMediaFile } = await import("./storage");

const bytes = new Uint8Array(1024 * 1024).map((_, i) => i % 251);

async function readAll(stream: ReadableStream<Uint8Array>) {
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

describe("media storage", () => {
  it("stores an upload and reads it back whole or by range", async () => {
    await saveMediaFile("abc123", "video/mp4", bytes);
    const file = await openMedia("abc123", "video/mp4");
    expect(file?.size).toBe(bytes.length);
    expect(await readAll(file!.stream())).toEqual(bytes);
    expect(await readAll(file!.stream({ start: 10, end: 19 }))).toEqual(bytes.slice(10, 20));
  });

  it("never overwrites a file: a media id always names the same bytes", async () => {
    await expect(saveMediaFile("abc123", "video/mp4", new Uint8Array([1]))).rejects.toThrow();
  });

  it("stops reading when the reader cancels, as browsers do mid-video", async () => {
    const file = await openMedia("abc123", "video/mp4");
    const reader = file!.stream().getReader();
    await reader.read();
    await reader.cancel();
    // An enqueue after the cancel would throw an uncaught error and fail this run.
    await new Promise((resolve) => setTimeout(resolve, 50));
  });

  it("finds seed media in the repo, and nothing for unknown ids or types", async () => {
    expect(await openMedia("37150fd5b13bfced69a66d0f101de481", "image/jpeg")).not.toBeNull();
    expect(await openMedia("missing", "image/jpeg")).toBeNull();
    expect(await openMedia("abc123", "text/html")).toBeNull();
    expect(await openMedia("../secret", "image/jpeg")).toBeNull();
  });

  it("removes an upload", async () => {
    await removeMediaFile("abc123", "video/mp4");
    expect(await openMedia("abc123", "video/mp4")).toBeNull();
  });
});
