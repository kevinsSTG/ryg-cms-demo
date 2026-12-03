import type { ContentDocument, Hero, PromoSlide, Scheduled, SeasonalStrip, TileRow, Toggle } from "./schema";

/**
 * What the page renders: only the items visible at one moment. Components
 * receive this and contain no visibility logic (ADR-0004).
 */
export type ResolvedContent = {
  seasonalStrip: SeasonalStrip | null;
  hero: Hero;
  promoSlides: PromoSlide[];
  tileRow: TileRow;
};

/**
 * An item is visible at `now` when it is enabled and `now` falls inside its
 * schedule. The start is inclusive and the end exclusive, so an item ending at
 * midnight is gone at midnight.
 */
export function isVisible(item: Scheduled, now: Date): boolean {
  if (!item.enabled) return false;
  const t = now.getTime();
  const { startsAt, endsAt } = item.schedule;
  if (startsAt !== null && t < Date.parse(startsAt)) return false;
  if (endsAt !== null && t >= Date.parse(endsAt)) return false;
  return true;
}

const enabled = <T extends Toggle>(items: T[]) => items.filter((item) => item.enabled);

/**
 * Decides what the page shows at one moment (ADR-0004). The public page calls
 * this with the newest published version and the real time; the preview calls
 * it with the draft and the preview date.
 */
export function resolveContent(doc: ContentDocument, now: Date): ResolvedContent {
  return {
    seasonalStrip: isVisible(doc.seasonalStrip, now) ? doc.seasonalStrip : null,
    hero: { ...doc.hero, buttons: enabled(doc.hero.buttons) },
    promoSlides: doc.promoCarousel.slides.filter((slide) => isVisible(slide, now)),
    tileRow: { ...doc.tileRow, tiles: enabled(doc.tileRow.tiles) },
  };
}
