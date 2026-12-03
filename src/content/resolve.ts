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
 * Where a scheduled item stands at one moment: visible, switched off by an
 * editor, not started yet, or ended. The admin shows this beside each item;
 * the page shows only the visible ones.
 */
export type ItemState = "visible" | "off" | "startsLater" | "ended";

/**
 * The state of `item` at `now`. Off wins over the schedule: an item switched
 * off is off whatever its dates. The start is inclusive and the end exclusive,
 * so an item ending at midnight is gone at midnight.
 */
export function itemState(item: Scheduled, now: Date): ItemState {
  if (!item.enabled) return "off";
  const t = now.getTime();
  const { startsAt, endsAt } = item.schedule;
  if (startsAt !== null && t < Date.parse(startsAt)) return "startsLater";
  if (endsAt !== null && t >= Date.parse(endsAt)) return "ended";
  return "visible";
}

/** An item is visible at `now` when it is enabled and `now` falls inside its schedule. */
export function isVisible(item: Scheduled, now: Date): boolean {
  return itemState(item, now) === "visible";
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
