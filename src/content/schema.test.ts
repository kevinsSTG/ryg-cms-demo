import { describe, expect, it } from "vitest";
import { CURRENT_SCHEMA_VERSION, contentDocumentSchema, linkSchema, parseContentDocument } from "./schema";
import { seedContent } from "./seed";

const clone = () => structuredClone(seedContent);

describe("contentDocumentSchema", () => {
  it("accepts the seed content unchanged", () => {
    expect(contentDocumentSchema.parse(seedContent)).toEqual(seedContent);
  });

  it("trims text and refuses text that is empty after trimming", () => {
    const doc = clone();
    doc.hero.headline = "  Raise Your Game™  ";
    expect(contentDocumentSchema.parse(doc).hero.headline).toBe("Raise Your Game™");
    doc.hero.headline = "   ";
    expect(contentDocumentSchema.safeParse(doc).success).toBe(false);
  });

  it("refuses a standard slide title too long for its single line", () => {
    const doc = clone();
    doc.promoCarousel.slides[1].title = "X".repeat(33);
    const result = contentDocumentSchema.safeParse(doc);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["promoCarousel", "slides", 1, "title"]);
  });

  it("allows at most four bullets on a slide", () => {
    const doc = clone();
    const slide = doc.promoCarousel.slides[1];
    if (slide.type !== "standard") throw new Error("expected the clinics slide");
    slide.bullets.push("A fifth bullet");
    expect(contentDocumentSchema.safeParse(doc).success).toBe(false);
  });

  it("requires exactly three offers on a sale slide", () => {
    const doc = clone();
    const sale = doc.promoCarousel.slides[0];
    if (sale.type !== "sale") throw new Error("expected the sale slide");
    sale.offers.pop();
    expect(contentDocumentSchema.safeParse(doc).success).toBe(false);
  });

  it("requires alt text unless the image is decorative", () => {
    const doc = clone();
    doc.tileRow.tiles[0].image.alt = "";
    const result = contentDocumentSchema.safeParse(doc);
    expect(result.error?.issues[0].path).toEqual(["tileRow", "tiles", 0, "image", "alt"]);
    doc.tileRow.tiles[0].image.decorative = true;
    expect(contentDocumentSchema.safeParse(doc).success).toBe(true);
  });

  it("refuses duplicate item ids within a list", () => {
    const doc = clone();
    doc.tileRow.tiles[1].id = doc.tileRow.tiles[0].id;
    const result = contentDocumentSchema.safeParse(doc);
    expect(result.error?.issues[0].path).toEqual(["tileRow", "tiles", 1, "id"]);
  });

  it("refuses a schedule that ends before it starts, and accepts open-ended ones", () => {
    const doc = clone();
    doc.seasonalStrip.schedule = { startsAt: "2026-12-25T08:00:00Z", endsAt: "2026-12-01T08:00:00Z" };
    expect(contentDocumentSchema.safeParse(doc).success).toBe(false);
    doc.seasonalStrip.schedule = { startsAt: "2026-12-01T08:00:00Z", endsAt: null };
    expect(contentDocumentSchema.safeParse(doc).success).toBe(true);
  });

  it("refuses schedule times that are not UTC ISO 8601", () => {
    const doc = clone();
    doc.seasonalStrip.schedule = { startsAt: "December 1", endsAt: null };
    expect(contentDocumentSchema.safeParse(doc).success).toBe(false);
    doc.seasonalStrip.schedule = { startsAt: "2026-12-01T00:00:00-08:00", endsAt: null };
    expect(contentDocumentSchema.safeParse(doc).success).toBe(false);
  });
});

describe("link targets", () => {
  const href = (value: string) => linkSchema.safeParse({ label: "Go", href: value, newTab: false }).success;

  it.each(["#", "#visit", "/lessons", "https://example.com/a?b=c", "http://example.com", "mailto:pro@example.com", "tel:+15035550100"])(
    "accepts %s",
    (value) => expect(href(value)).toBe(true),
  );

  it.each(["javascript:alert(1)", "JavaScript:alert(1)", "data:text/html,hi", "//evil.example", "example.com", ""])(
    "refuses %s",
    (value) => expect(href(value)).toBe(false),
  );
});

describe("parseContentDocument", () => {
  it("reads a current document", () => {
    expect(parseContentDocument(JSON.parse(JSON.stringify(seedContent)))).toEqual(seedContent);
  });

  it("refuses a document from a newer schema version", () => {
    expect(() => parseContentDocument({ ...seedContent, schemaVersion: CURRENT_SCHEMA_VERSION + 1 })).toThrow(
      /reads up to/,
    );
  });

  it("refuses something that is not a versioned document", () => {
    expect(() => parseContentDocument(null)).toThrow(/must be an object/);
    expect(() => parseContentDocument([])).toThrow(/must be an object/);
    expect(() => parseContentDocument({ ...seedContent, schemaVersion: undefined })).toThrow(/no valid schemaVersion/);
  });

  it("validates after reading", () => {
    expect(() => parseContentDocument({ ...seedContent, hero: { ...seedContent.hero, headline: "" } })).toThrow();
  });
});
