import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seedContent, seedMedia } from "@/content/seed";

// The server functions run against a throwaway in-memory store and media folder.
const mediaDir = mkdtempSync(path.join(tmpdir(), "redtail-media-"));
vi.stubEnv("CONTENT_DATABASE_PATH", ":memory:");
vi.stubEnv("MEDIA_DIRECTORY", mediaDir);
afterAll(() => rmSync(mediaDir, { recursive: true, force: true }));

const requireEditor = vi.fn();
const requirePublisher = vi.fn();
vi.mock("@/auth/require-editor", () => ({
  requireEditor: () => requireEditor(),
  requirePublisher: () => requirePublisher(),
}));

const { deleteMedia, demoReset, publishDraft, revertDraft, saveDraft } = await import("./actions");
const { contentStore } = await import("@/content/store");
const { saveMediaFile } = await import("@/media/storage");

const DEMO_EDITOR = { id: "demo-editor", name: "Demo editor" };
const PUBLISHER = { id: "publisher", name: "A publisher" };
const SEED_ACTOR = { id: "seed", name: "Seed content" };

/** The seed with a different hero headline. */
const withHeadline = (headline: string) => ({ ...seedContent, hero: { ...seedContent.hero, headline } });

beforeEach(() => {
  requireEditor.mockReset().mockResolvedValue(DEMO_EDITOR);
  requirePublisher.mockReset().mockResolvedValue(PUBLISHER);
});

afterEach(async () => {
  // Back to the seed as both the draft and the newest published version.
  await contentStore().demoReset(SEED_ACTOR);
});

describe("saveDraft", () => {
  it("passes the authorization seam before touching the draft", async () => {
    requireEditor.mockRejectedValue(new Error("Not signed in"));
    const edited = { ...seedContent, hero: { ...seedContent.hero, headline: "Edited" } };
    await expect(saveDraft(edited)).rejects.toThrow("Not signed in");
    expect((await contentStore().getDraft()).document.hero.headline).toBe(seedContent.hero.headline);
  });

  it("saves a valid document as the draft without publishing it", async () => {
    const result = await saveDraft(withHeadline("  Edited  "));
    expect(result).toMatchObject({ ok: true, unpublishedChanges: true });
    expect(requireEditor).toHaveBeenCalled();
    expect((await contentStore().getDraft()).document.hero.headline).toBe("Edited");
    expect((await contentStore().getPublished()).document.hero.headline).toBe(seedContent.hero.headline);
  });

  it("refuses an invalid document and keeps the previous draft", async () => {
    const invalid = { ...seedContent, hero: { ...seedContent.hero, headline: "" } };
    const result = await saveDraft(invalid);
    expect(result).toEqual({ ok: false, error: "The draft was not saved: hero.headline: Required" });
    expect((await contentStore().getDraft()).document.hero.headline).toBe(seedContent.hero.headline);
  });

  it("refuses something that is not a content document at all", async () => {
    const result = await saveDraft({ schemaVersion: 1 });
    expect(result.ok).toBe(false);
  });

  it("reports no unpublished changes once the draft matches the published version again", async () => {
    await saveDraft(withHeadline("Edited"));
    const result = await saveDraft(seedContent);
    expect(result).toMatchObject({ ok: true, unpublishedChanges: false });
  });
});

describe("publishDraft", () => {
  it("passes the publish check, not only the editor check, before publishing", async () => {
    await saveDraft(withHeadline("Edited"));
    requirePublisher.mockRejectedValue(new Error("Not allowed to publish"));
    await expect(publishDraft()).rejects.toThrow("Not allowed to publish");
    expect((await contentStore().getPublished()).document.hero.headline).toBe(seedContent.hero.headline);
  });

  it("makes the stored draft the newest published version and records the publisher", async () => {
    await saveDraft(withHeadline("Edited"));
    const before = await contentStore().getPublished();
    const result = await publishDraft();
    const after = await contentStore().getPublished();
    expect(after.id).toBeGreaterThan(before.id);
    expect(after.document.hero.headline).toBe("Edited");
    expect(after.publishedBy).toEqual(PUBLISHER);
    expect(result).toEqual({
      ok: true,
      published: { id: after.id, publishedAt: after.publishedAt.toISOString(), publishedBy: PUBLISHER.name },
    });
  });
});

describe("revertDraft", () => {
  it("passes the authorization seam before touching the draft", async () => {
    await saveDraft(withHeadline("Edited"));
    requireEditor.mockRejectedValue(new Error("Not signed in"));
    await expect(revertDraft()).rejects.toThrow("Not signed in");
    expect((await contentStore().getDraft()).document.hero.headline).toBe("Edited");
  });

  it("replaces the draft with the newest published version and returns it for the editor", async () => {
    await saveDraft(withHeadline("Published headline"));
    await publishDraft();
    await saveDraft(withHeadline("Discarded headline"));
    const result = await revertDraft();
    const draft = await contentStore().getDraft();
    expect(draft.document.hero.headline).toBe("Published headline");
    expect(result).toMatchObject({
      ok: true,
      document: draft.document,
      savedAt: draft.updatedAt.toISOString(),
      published: { publishedBy: PUBLISHER.name },
    });
    expect(await saveDraft(draft.document)).toMatchObject({ ok: true, unpublishedChanges: false });
  });
});

describe("demoReset", () => {
  const upload = { id: "fedcba9876543210", name: "Test upload", contentType: "image/webp", width: 10, height: 10, byteSize: 3 };
  const file = path.join(mediaDir, `${upload.id}.webp`);
  // The store's demo reset after each test forgets the row; the file is ours to remove.
  afterEach(() => rmSync(file, { force: true }));

  /** An edited, published draft that uses an upload, and an unpublished edit on top. */
  async function changeEverything() {
    await contentStore().addMedia(upload);
    await saveMediaFile(upload.id, upload.contentType, new Uint8Array([1, 2, 3]));
    const doc = withHeadline("Published headline");
    doc.tileRow = structuredClone(seedContent.tileRow);
    doc.tileRow.tiles[0].image.mediaId = upload.id;
    await saveDraft(doc);
    await publishDraft();
    await saveDraft({ ...doc, hero: { ...doc.hero, headline: "Unpublished headline" } });
  }

  it("passes the publish check before changing anything", async () => {
    await changeEverything();
    requirePublisher.mockRejectedValue(new Error("Not allowed to publish"));
    await expect(demoReset()).rejects.toThrow("Not allowed to publish");
    expect((await contentStore().getDraft()).document.hero.headline).toBe("Unpublished headline");
    expect((await contentStore().getPublished()).document.hero.headline).toBe("Published headline");
    expect(await contentStore().getMedia(upload.id)).not.toBeNull();
    expect(existsSync(file)).toBe(true);
  });

  it("puts the seed back as the draft and the newest published version, recording the publisher", async () => {
    await changeEverything();
    const before = await contentStore().getPublished();
    const result = await demoReset();
    const draft = await contentStore().getDraft();
    const after = await contentStore().getPublished();
    expect(after.id).toBeGreaterThan(before.id);
    expect(after.document).toEqual(seedContent);
    expect(after.publishedBy).toEqual(PUBLISHER);
    expect(draft.document).toEqual(seedContent);
    expect(result).toEqual({
      ok: true,
      document: seedContent,
      savedAt: draft.updatedAt.toISOString(),
      published: { id: after.id, publishedAt: after.publishedAt.toISOString(), publishedBy: PUBLISHER.name },
      removedMediaIds: [upload.id],
    });
  });

  it("deletes the uploads, rows and files, and keeps the seed media", async () => {
    await changeEverything();
    await demoReset();
    expect(await contentStore().getMedia(upload.id)).toBeNull();
    expect(existsSync(file)).toBe(false);
    expect(await contentStore().listMedia()).toHaveLength(seedMedia.length);
  });
});

describe("deleteMedia", () => {
  const upload = { id: "0123456789abcdef", name: "Spare photo", contentType: "image/webp", width: 10, height: 10, byteSize: 3 };
  const file = path.join(mediaDir, `${upload.id}.webp`);

  beforeEach(async () => {
    if (!(await contentStore().getMedia(upload.id))) await contentStore().addMedia(upload);
    if (!existsSync(file)) await saveMediaFile(upload.id, upload.contentType, new Uint8Array([1, 2, 3]));
  });

  it("passes the authorization seam before deleting anything", async () => {
    requireEditor.mockRejectedValue(new Error("Not signed in"));
    await expect(deleteMedia(upload.id)).rejects.toThrow("Not signed in");
    expect(await contentStore().getMedia(upload.id)).not.toBeNull();
    expect(existsSync(file)).toBe(true);
  });

  it("deletes an upload nothing uses: its row and its file", async () => {
    expect(await deleteMedia(upload.id)).toEqual({ ok: true });
    expect(await contentStore().getMedia(upload.id)).toBeNull();
    expect(existsSync(file)).toBe(false);
  });

  it("keeps media the draft uses, and says why", async () => {
    const doc = structuredClone(seedContent);
    doc.tileRow.tiles[0].image.mediaId = upload.id;
    await saveDraft(doc);
    expect(await deleteMedia(upload.id)).toEqual({ ok: false, error: "The draft uses it." });
    expect(existsSync(file)).toBe(true);
  });

  it("never deletes seed media", async () => {
    expect(await deleteMedia(seedMedia[0].id)).toEqual({
      ok: false,
      error: "It is part of the seed content, which a demo reset needs.",
    });
  });
});
