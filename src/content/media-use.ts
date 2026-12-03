import type { ContentDocument } from "./schema";

/**
 * Every media id a content document refers to: the hero background (and its
 * poster), slide photos and tile images, whether or not the item is enabled
 * or scheduled. Media in this set is in use and cannot be deleted.
 */
export function usedMediaIds(doc: ContentDocument): Set<string> {
  const ids = new Set<string>();
  const { background } = doc.hero;
  if (background.kind === "video") {
    ids.add(background.mediaId);
    ids.add(background.posterMediaId);
  } else {
    ids.add(background.image.mediaId);
  }
  for (const slide of doc.promoCarousel.slides) {
    if (slide.type !== "giftCard") ids.add(slide.image.mediaId);
  }
  for (const tile of doc.tileRow.tiles) ids.add(tile.image.mediaId);
  return ids;
}
