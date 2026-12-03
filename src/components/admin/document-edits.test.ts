import { describe, expect, it } from "vitest";
import { contentDocumentSchema, heroSchema, linkSchema, saleDetailsSchema, saleSlideSchema, standardSlideSchema, tileRowSchema } from "@/content/schema";
import { seedContent } from "@/content/seed";
import {
  bindFields,
  countIssuesWithin,
  duplicateAt,
  expansionKeyForPath,
  groupIssues,
  moveItem,
  unusedId,
} from "./document-edits";
import { countLimits, textLimits } from "./limits";

describe("moveItem", () => {
  it("moves an item forwards and backwards", () => {
    expect(moveItem(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveItem(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
  });

  it("leaves the list alone for an out-of-range move", () => {
    expect(moveItem(["a", "b"], 0, 5)).toEqual(["a", "b"]);
  });
});

describe("unusedId", () => {
  it("returns the stem when it is free, and numbers it when it is not", () => {
    expect(unusedId("gift-card-copy", [{ id: "gift-card" }])).toBe("gift-card-copy");
    expect(unusedId("gift-card-copy", [{ id: "gift-card-copy" }, { id: "gift-card-copy-2" }])).toBe("gift-card-copy-3");
  });

  it("keeps ids within the schema's pattern and length", () => {
    const id = unusedId(`${"x".repeat(70)} Copy!`, []);
    expect(id).toMatch(/^[a-z0-9-]{1,64}$/);
  });
});

describe("duplicateAt", () => {
  it("inserts a disabled copy with a new id after the original, keeping its schedule", () => {
    const slides = structuredClone(seedContent.promoCarousel.slides);
    slides[3].schedule = { startsAt: "2026-12-01T08:00:00Z", endsAt: null };
    const next = duplicateAt(slides, 3);
    expect(next.map((s) => s.id)).toEqual(["holiday-sale", "intro-clinics", "junior-camps", "gift-card", "gift-card-copy"]);
    expect(next[4]).toEqual({ ...slides[3], id: "gift-card-copy", enabled: false });
    const doc = { ...seedContent, promoCarousel: { slides: next } };
    expect(contentDocumentSchema.safeParse(doc).success).toBe(true);
  });

  it("does not share nested values with the original", () => {
    const tiles = structuredClone(seedContent.tileRow.tiles);
    const next = duplicateAt(tiles, 0);
    next[1].image.alt = "Changed";
    expect(next[0].image.alt).toBe(tiles[0].image.alt);
  });
});

describe("bindFields", () => {
  it("replaces one property and extends the path", () => {
    let changed: unknown;
    const field = bindFields({ label: "Go", href: "#", newTab: false }, (v) => (changed = v), ["hero", "buttons", 0, "link"]);
    const label = field("label");
    expect(label.path).toEqual(["hero", "buttons", 0, "link", "label"]);
    label.onChange("Book");
    expect(changed).toEqual({ label: "Book", href: "#", newTab: false });
  });
});

describe("issues", () => {
  it("groups validation messages by path and counts them within an item", () => {
    const doc = structuredClone(seedContent);
    doc.promoCarousel.slides[1].title = "";
    doc.promoCarousel.slides[1].tag = "X".repeat(25);
    doc.tileRow.tiles[0].image.alt = "";
    const result = contentDocumentSchema.safeParse(doc);
    if (result.success) throw new Error("expected issues");
    const issues = groupIssues(result.error.issues);
    expect(issues.get("promoCarousel.slides.1.title")).toEqual(["Required"]);
    expect(issues.get("promoCarousel.slides.1.tag")).toEqual(["Use 24 characters or fewer"]);
    expect(countIssuesWithin(issues, ["promoCarousel", "slides", 1])).toBe(2);
    expect(countIssuesWithin(issues, ["promoCarousel", "slides", 0])).toBe(0);
    expect(countIssuesWithin(issues, ["tileRow"])).toBe(1);
  });

  it("counts a value that breaks two rules once", () => {
    const doc = structuredClone(seedContent);
    doc.hero.buttons[0].link.href = "";
    const result = contentDocumentSchema.safeParse(doc);
    if (result.success) throw new Error("expected issues");
    const issues = groupIssues(result.error.issues);
    expect(issues.get("hero.buttons.0.link.href")?.[0]).toBe("Required");
    expect(countIssuesWithin(issues, ["hero"])).toBe(1);
  });

  it("finds the list item that holds a path, so it can be opened", () => {
    expect(expansionKeyForPath(seedContent, ["promoCarousel", "slides", 3, "bullets", 0])).toBe("slide:gift-card");
    expect(expansionKeyForPath(seedContent, ["tileRow", "tiles", 0, "image", "alt"])).toBe("tile:instructors");
    expect(expansionKeyForPath(seedContent, ["hero", "buttons", 1])).toBe("hero-button:purchase-gift-card");
    expect(expansionKeyForPath(seedContent, ["hero", "headline"])).toBeNull();
    expect(expansionKeyForPath(seedContent, ["tileRow", "tiles", 9, "title"])).toBeNull();
  });
});

describe("limits read from the schema", () => {
  it("reads character limits and whether text is required", () => {
    expect(textLimits(standardSlideSchema.shape.title)).toEqual({ required: true, max: 32 });
    expect(textLimits(standardSlideSchema.shape.note)).toEqual({ required: false, max: 80 });
    expect(textLimits(linkSchema.shape.label)).toEqual({ required: true, max: 24 });
  });

  it("reads item counts, including fixed counts", () => {
    expect(countLimits(standardSlideSchema.shape.bullets)).toEqual({ min: 0, max: 4 });
    expect(countLimits(saleSlideSchema.shape.offers)).toEqual({ min: 3, max: 3 });
    expect(countLimits(saleDetailsSchema.shape.sections.element.shape.bullets)).toEqual({ min: 1, max: 15 });
    expect(countLimits(heroSchema.shape.buttons)).toEqual({ min: 0, max: 4 });
    expect(countLimits(tileRowSchema.shape.tiles)).toEqual({ min: 0, max: 8 });
  });
});
