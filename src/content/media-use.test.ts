import { describe, expect, it } from "vitest";
import { usedMediaIds } from "./media-use";
import { seedContent, seedMedia } from "./seed";

describe("usedMediaIds", () => {
  it("finds every seed media file in the seed content, including the video's poster", () => {
    expect([...usedMediaIds(seedContent)].sort()).toEqual(seedMedia.map((m) => m.id).sort());
  });

  it("counts switched-off items and an image hero background", () => {
    const doc = structuredClone(seedContent);
    doc.tileRow.tiles[0].enabled = false;
    doc.tileRow.tiles[0].image.mediaId = "tile-upload";
    doc.hero.background = {
      kind: "image",
      image: { mediaId: "hero-upload", alt: "", decorative: true, focalPoint: { x: 50, y: 50 } },
    };
    const ids = usedMediaIds(doc);
    expect(ids.has("tile-upload")).toBe(true);
    expect(ids.has("hero-upload")).toBe(true);
    expect(ids.has(seedMedia[0].id)).toBe(false); // the hero video is no longer used
  });
});
