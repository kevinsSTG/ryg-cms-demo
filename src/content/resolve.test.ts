import { describe, expect, it } from "vitest";
import { isVisible, resolveContent } from "./resolve";
import { seedContent } from "./seed";
import type { ContentDocument, PromoSlide, Schedule } from "./schema";

const NOW = new Date("2026-12-10T20:00:00Z");

function item(enabled: boolean, schedule: Schedule = { startsAt: null, endsAt: null }) {
  return { id: "x", enabled, schedule };
}

describe("isVisible", () => {
  it("hides a disabled item even inside its schedule", () => {
    expect(isVisible(item(false), NOW)).toBe(false);
  });

  it("shows an enabled item with no schedule", () => {
    expect(isVisible(item(true), NOW)).toBe(true);
  });

  it("hides an item before its start and shows it from the start instant", () => {
    const startsAt = "2026-12-10T20:00:00Z";
    expect(isVisible(item(true, { startsAt, endsAt: null }), new Date("2026-12-10T19:59:59.999Z"))).toBe(false);
    expect(isVisible(item(true, { startsAt, endsAt: null }), new Date(startsAt))).toBe(true);
  });

  it("shows an item until just before its end and hides it from the end instant", () => {
    const endsAt = "2026-12-25T08:00:00Z";
    expect(isVisible(item(true, { startsAt: null, endsAt }), new Date("2026-12-25T07:59:59.999Z"))).toBe(true);
    expect(isVisible(item(true, { startsAt: null, endsAt }), new Date(endsAt))).toBe(false);
  });

  it("requires both ends of a closed schedule", () => {
    const schedule = { startsAt: "2026-11-23T08:00:00Z", endsAt: "2026-12-25T08:00:00Z" };
    expect(isVisible(item(true, schedule), new Date("2026-11-20T00:00:00Z"))).toBe(false);
    expect(isVisible(item(true, schedule), NOW)).toBe(true);
    expect(isVisible(item(true, schedule), new Date("2026-12-26T00:00:00Z"))).toBe(false);
  });
});

function withSlides(slides: PromoSlide[]): ContentDocument {
  return { ...seedContent, promoCarousel: { slides } };
}

describe("resolveContent", () => {
  it("reproduces the Option 1 artboard from the seed: strip on, three slides, five tiles", () => {
    const resolved = resolveContent(seedContent, NOW);
    expect(resolved.seasonalStrip?.pillLabel).toBe("Holiday sale");
    expect(resolved.promoSlides.map((s) => s.id)).toEqual(["intro-clinics", "junior-camps", "gift-card"]);
    expect(resolved.hero.buttons).toHaveLength(3);
    expect(resolved.tileRow.tiles).toHaveLength(5);
  });

  it("drops the seasonal strip when it is not visible", () => {
    const doc = { ...seedContent, seasonalStrip: { ...seedContent.seasonalStrip, enabled: false } };
    expect(resolveContent(doc, NOW).seasonalStrip).toBeNull();
  });

  it("keeps visible slides in array order", () => {
    const [sale, clinics, camps, gift] = seedContent.promoCarousel.slides;
    const doc = withSlides([{ ...gift }, { ...sale, enabled: true }, { ...clinics, enabled: false }, camps]);
    expect(resolveContent(doc, NOW).promoSlides.map((s) => s.id)).toEqual(["gift-card", "holiday-sale", "junior-camps"]);
  });

  it("hides a scheduled slide once its schedule has ended", () => {
    const sale = { ...seedContent.promoCarousel.slides[0], enabled: true, schedule: { startsAt: null, endsAt: "2026-12-25T08:00:00Z" } };
    const doc = withSlides([sale]);
    expect(resolveContent(doc, new Date("2026-12-24T12:00:00Z")).promoSlides).toHaveLength(1);
    expect(resolveContent(doc, new Date("2026-12-26T12:00:00Z")).promoSlides).toHaveLength(0);
  });

  it("returns no slides when none is visible", () => {
    const doc = withSlides(seedContent.promoCarousel.slides.map((s) => ({ ...s, enabled: false })));
    expect(resolveContent(doc, NOW).promoSlides).toEqual([]);
  });

  it("drops disabled tiles and hero buttons, keeping order", () => {
    const tiles = seedContent.tileRow.tiles.map((t, i) => ({ ...t, enabled: i !== 1 }));
    const buttons = seedContent.hero.buttons.map((b, i) => ({ ...b, enabled: i !== 0 }));
    const doc = { ...seedContent, tileRow: { ...seedContent.tileRow, tiles }, hero: { ...seedContent.hero, buttons } };
    const resolved = resolveContent(doc, NOW);
    const ids = <T extends { id: string }>(items: T[]) => items.map((x) => x.id);
    expect(ids(resolved.tileRow.tiles)).toEqual(ids(seedContent.tileRow.tiles.filter((_, i) => i !== 1)));
    expect(ids(resolved.hero.buttons)).toEqual(ids(seedContent.hero.buttons.slice(1)));
  });
});
