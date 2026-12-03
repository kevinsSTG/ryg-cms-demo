import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seedContent } from "@/content/seed";

// The server functions run against a throwaway in-memory store.
vi.stubEnv("CONTENT_DATABASE_PATH", ":memory:");

const requireEditor = vi.fn();
const requirePublisher = vi.fn();
vi.mock("@/auth/require-editor", () => ({
  requireEditor: () => requireEditor(),
  requirePublisher: () => requirePublisher(),
}));

const { publishDraft, revertDraft, saveDraft } = await import("./actions");
const { contentStore } = await import("@/content/store");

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
