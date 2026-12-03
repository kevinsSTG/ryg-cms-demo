import { describe, expect, it } from "vitest";
import { sameContent } from "./same-content";
import type { ContentDocument } from "./schema";
import { seedContent } from "./seed";

/** A deep copy of `value` with every object's keys in reverse order. */
function reverseKeys<T>(value: T): T {
  if (Array.isArray(value)) return value.map(reverseKeys) as T;
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).reverse().map(([k, v]) => [k, reverseKeys(v)])) as T;
  }
  return value;
}

describe("sameContent", () => {
  it("ignores the order of keys", () => {
    expect(sameContent(seedContent, reverseKeys(seedContent))).toBe(true);
  });

  it("notices a changed value deep in the document", () => {
    const [first, ...rest] = seedContent.tileRow.tiles;
    const edited: ContentDocument = {
      ...seedContent,
      tileRow: { ...seedContent.tileRow, tiles: [{ ...first, image: { ...first.image, alt: "Changed" } }, ...rest] },
    };
    expect(sameContent(seedContent, edited)).toBe(false);
  });

  it("counts the order of a list, which is display order", () => {
    const slides = [...seedContent.promoCarousel.slides].reverse();
    expect(sameContent(seedContent, { ...seedContent, promoCarousel: { slides } })).toBe(false);
  });
});
