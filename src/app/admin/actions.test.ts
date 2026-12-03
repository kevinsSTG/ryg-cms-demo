import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seedContent } from "@/content/seed";

// The server functions run against a throwaway in-memory store.
vi.stubEnv("CONTENT_DATABASE_PATH", ":memory:");

const requireEditor = vi.fn();
vi.mock("@/auth/require-editor", () => ({ requireEditor: () => requireEditor() }));

const { saveDraft } = await import("./actions");
const { contentStore } = await import("@/content/store");

beforeEach(() => {
  requireEditor.mockResolvedValue({ id: "demo-editor", name: "Demo editor" });
});

afterEach(async () => {
  await contentStore().saveDraft(seedContent);
});

describe("saveDraft", () => {
  it("passes the authorization seam before touching the draft", async () => {
    requireEditor.mockRejectedValue(new Error("Not signed in"));
    const edited = { ...seedContent, hero: { ...seedContent.hero, headline: "Edited" } };
    await expect(saveDraft(edited)).rejects.toThrow("Not signed in");
    expect((await contentStore().getDraft()).document.hero.headline).toBe(seedContent.hero.headline);
  });

  it("saves a valid document as the draft without publishing it", async () => {
    const edited = { ...seedContent, hero: { ...seedContent.hero, headline: "  Edited  " } };
    const result = await saveDraft(edited);
    expect(result.ok).toBe(true);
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
});
