import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveContent } from "./resolve";
import type { ContentDocument } from "./schema";
import { seedContent, seedMedia } from "./seed";
import { openContentStore, SEED_ACTOR, type ContentStore } from "./store";

const KEVIN = { id: "kevin", name: "Kevin" };
const DEMO_EDITOR = { id: "demo-editor", name: "Demo editor" };

let clock: Date;
let store: ContentStore;

beforeEach(() => {
  clock = new Date("2026-12-02T18:00:00Z");
  store = openContentStore(":memory:", { now: () => clock });
});

afterEach(() => store.close());

/** Moves the clock forward so each write gets a later time. */
const tick = () => (clock = new Date(clock.getTime() + 60_000));

const slideIds = (doc: ContentDocument) => doc.promoCarousel.slides.map((s) => s.id);

/** Returns a copy of `doc` with the slide `id` moved to `index`. */
function moveSlide(doc: ContentDocument, id: string, index: number): ContentDocument {
  const slides = doc.promoCarousel.slides.filter((s) => s.id !== id);
  slides.splice(index, 0, doc.promoCarousel.slides.find((s) => s.id === id)!);
  return { ...doc, promoCarousel: { slides } };
}

describe("a new content store", () => {
  it("starts with the seed content as the draft and as the first published version", async () => {
    const draft = await store.getDraft();
    const published = await store.getPublished();
    expect(draft.document).toEqual(seedContent);
    expect(published.document).toEqual(seedContent);
    expect(published.publishedBy).toEqual(SEED_ACTOR);
    expect(published.publishedAt).toEqual(clock);
  });

  it("lists the seed media", async () => {
    const media = await store.listMedia();
    expect(media.map((m) => m.id).sort()).toEqual(seedMedia.map((m) => m.id).sort());
  });

  it("keeps its content when reopened, instead of seeding again", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "redtail-store-"));
    const file = path.join(dir, "nested", "content.db");
    const first = openContentStore(file);
    try {
      await first.saveDraft({ ...seedContent, hero: { ...seedContent.hero, headline: "Edited" } });
      await first.publish(KEVIN);
    } finally {
      first.close();
    }
    const second = openContentStore(file);
    try {
      expect((await second.getDraft()).document.hero.headline).toBe("Edited");
      expect((await second.getPublished()).document.hero.headline).toBe("Edited");
    } finally {
      second.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("saving the draft", () => {
  it("changes the draft but not what visitors see", async () => {
    tick();
    const draft = await store.saveDraft(moveSlide(seedContent, "gift-card", 0));
    expect(draft.updatedAt).toEqual(clock);
    expect(slideIds((await store.getDraft()).document)).toEqual(["gift-card", "holiday-sale", "intro-clinics", "junior-camps"]);
    expect((await store.getPublished()).document).toEqual(seedContent);
  });

  it("refuses a document the schema refuses and keeps the previous draft", async () => {
    const invalid = { ...seedContent, hero: { ...seedContent.hero, headline: "" } };
    await expect(store.saveDraft(invalid)).rejects.toThrow();
    expect((await store.getDraft()).document).toEqual(seedContent);
  });

  it("stores the schema's normalised form", async () => {
    await store.saveDraft({ ...seedContent, hero: { ...seedContent.hero, headline: "  Swing  " } });
    expect((await store.getDraft()).document.hero.headline).toBe("Swing");
  });
});

describe("publishing", () => {
  it("makes the draft the newest published version, recording who and when", async () => {
    const first = await store.getPublished();
    await store.saveDraft(moveSlide(seedContent, "gift-card", 0));
    tick();
    const published = await store.publish(KEVIN);
    expect(published.id).toBeGreaterThan(first.id);
    expect(published.publishedBy).toEqual(KEVIN);
    expect(published.publishedAt).toEqual(clock);
    expect(await store.getPublished()).toEqual(published);
  });

  it("snapshots the draft: later edits do not change the published version", async () => {
    await store.saveDraft(moveSlide(seedContent, "gift-card", 0));
    await store.publish(KEVIN);
    await store.saveDraft(seedContent);
    expect(slideIds((await store.getPublished()).document)[0]).toBe("gift-card");
  });
});

describe("reverting", () => {
  it("replaces the draft with the newest published version", async () => {
    await store.saveDraft(moveSlide(seedContent, "gift-card", 0));
    await store.publish(KEVIN);
    await store.saveDraft({ ...seedContent, hero: { ...seedContent.hero, headline: "Unwanted" } });
    tick();
    const draft = await store.revert();
    expect(draft.updatedAt).toEqual(clock);
    expect((await store.getDraft()).document).toEqual((await store.getPublished()).document);
    expect(slideIds(draft.document)[0]).toBe("gift-card");
  });
});

describe("demo reset", () => {
  it("returns the draft and the published page to the seed content", async () => {
    await store.saveDraft(moveSlide(seedContent, "gift-card", 0));
    await store.publish(KEVIN);
    await store.saveDraft({ ...seedContent, hero: { ...seedContent.hero, headline: "Unpublished" } });
    tick();
    const before = await store.getPublished();
    const { draft, published } = await store.demoReset(DEMO_EDITOR);
    expect(published.document).toEqual(seedContent);
    expect(published.id).toBeGreaterThan(before.id);
    expect(published.publishedBy).toEqual(DEMO_EDITOR);
    expect(draft).toEqual({ document: seedContent, updatedAt: clock });
    expect(await store.getPublished()).toEqual(published);
    expect(await store.getDraft()).toEqual(draft);
  });

  it("forgets every upload, even one the draft and the published page used, and returns them", async () => {
    const photo = { id: "a1b2c3", name: "New photo", contentType: "image/webp", width: 10, height: 10, byteSize: 3 };
    const clip = { id: "d4e5f6", name: "New clip", contentType: "video/mp4", width: 16, height: 9, byteSize: 5 };
    await store.addMedia(photo);
    await store.addMedia(clip);
    const doc = structuredClone(seedContent);
    doc.tileRow.tiles[0].image.mediaId = photo.id;
    await store.saveDraft(doc);
    await store.publish(KEVIN);
    const { removedMedia } = await store.demoReset(DEMO_EDITOR);
    expect(removedMedia.map((m) => m.id).toSorted()).toEqual([photo.id, clip.id]);
    expect(removedMedia.find((m) => m.id === clip.id)).toMatchObject({ contentType: "video/mp4" });
    expect((await store.listMedia()).map((m) => m.id).toSorted()).toEqual(seedMedia.map((m) => m.id).toSorted());
  });

  it("keeps the seed media when there are no uploads", async () => {
    const { removedMedia } = await store.demoReset(DEMO_EDITOR);
    expect(removedMedia).toEqual([]);
    expect(await store.listMedia()).toHaveLength(seedMedia.length);
  });
});

describe("media", () => {
  const upload = { id: "a1b2c3", name: "New photo", contentType: "image/webp", width: 2400, height: 1600, byteSize: 1234 };

  /** The seed with the first tile showing `mediaId`. */
  function withTileImage(mediaId: string): ContentDocument {
    const doc = structuredClone(seedContent);
    doc.tileRow.tiles[0].image.mediaId = mediaId;
    return doc;
  }

  it("records an upload and finds it again", async () => {
    const added = await store.addMedia(upload);
    expect(added).toEqual({ ...upload, createdAt: clock });
    expect(await store.getMedia(upload.id)).toEqual(added);
    expect((await store.listMedia()).map((m) => m.id)).toContain(upload.id);
    expect(await store.getMedia("missing")).toBeNull();
  });

  it("deletes media nothing uses", async () => {
    await store.addMedia(upload);
    expect(await store.deleteMedia(upload.id)).toMatchObject({ ok: true, media: { id: upload.id } });
    expect(await store.getMedia(upload.id)).toBeNull();
    expect(await store.deleteMedia(upload.id)).toEqual({ ok: false, reason: "notFound" });
  });

  it("keeps media the draft uses, even on an item that is switched off", async () => {
    await store.addMedia(upload);
    const doc = withTileImage(upload.id);
    doc.tileRow.tiles[0].enabled = false;
    await store.saveDraft(doc);
    expect(await store.deleteMedia(upload.id)).toEqual({ ok: false, reason: "inDraft" });
  });

  it("keeps media visitors still see after the draft stopped using it", async () => {
    await store.addMedia(upload);
    await store.saveDraft(withTileImage(upload.id));
    await store.publish(KEVIN);
    await store.saveDraft(seedContent);
    expect(await store.deleteMedia(upload.id)).toEqual({ ok: false, reason: "published" });
  });

  it("never deletes seed media, which a demo reset needs", async () => {
    for (const { id } of seedMedia) {
      expect(await store.deleteMedia(id)).toEqual({ ok: false, reason: "seed" });
    }
  });
});

// The build-step-2 acceptance check: the design's three content states come
// from stored data alone, with no code change.
describe("the design's content states", () => {
  const DEC_10 = new Date("2026-12-10T20:00:00Z");

  async function visibleAfterPublishing(doc: ContentDocument, now = DEC_10) {
    await store.saveDraft(doc);
    await store.publish(KEVIN);
    const resolved = resolveContent((await store.getPublished()).document, now);
    return { strip: resolved.seasonalStrip !== null, slides: resolved.promoSlides.map((s) => s.id) };
  }

  it("Option 1: strip on; clinics, junior camps, gift card", async () => {
    const resolved = resolveContent((await store.getPublished()).document, DEC_10);
    expect(resolved.seasonalStrip).not.toBeNull();
    expect(resolved.promoSlides.map((s) => s.id)).toEqual(["intro-clinics", "junior-camps", "gift-card"]);
  });

  it("Giftcard: the gift card slide first", async () => {
    const doc = moveSlide(seedContent, "gift-card", 0);
    expect(await visibleAfterPublishing(doc)).toEqual({
      strip: true,
      slides: ["gift-card", "intro-clinics", "junior-camps"],
    });
  });

  it("Holiday sale: strip off, the sale slide first until December 24 ends in Beaverton", async () => {
    const doc = structuredClone(seedContent);
    doc.seasonalStrip.enabled = false;
    const sale = doc.promoCarousel.slides[0];
    sale.enabled = true;
    sale.schedule = { startsAt: null, endsAt: "2026-12-25T08:00:00Z" }; // midnight, Pacific time
    expect(await visibleAfterPublishing(doc)).toEqual({
      strip: false,
      slides: ["holiday-sale", "intro-clinics", "junior-camps", "gift-card"],
    });
    const dec26 = resolveContent((await store.getPublished()).document, new Date("2026-12-26T20:00:00Z"));
    expect(dec26.promoSlides.map((s) => s.id)).toEqual(["intro-clinics", "junior-camps", "gift-card"]);
  });
});
