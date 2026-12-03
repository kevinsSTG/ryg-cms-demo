// Types for the content document (ADR-0002). Hand-written for now; once the
// Zod schema exists (build step 2) these become `z.infer` exports of the same
// names and this file goes away.

/** UTC ISO 8601 timestamps. `null` means open-ended. */
export type Schedule = { startsAt: string | null; endsAt: string | null };

export type Toggle = { id: string; enabled: boolean };
export type Scheduled = Toggle & { schedule: Schedule };

export type Link = { label: string; href: string; newTab: boolean };

/** Percentages from the top-left corner; maps to CSS `object-position`. */
export type FocalPoint = { x: number; y: number };

/** One use of an image. Alt text and focal point belong to the use, not the media. */
export type ImageUse = {
  mediaId: string;
  alt: string;
  decorative: boolean;
  focalPoint: FocalPoint;
};

export type SeasonalStrip = Scheduled & {
  pillLabel: string;
  message: string;
  link: Link;
};

export type HeroBackground =
  | { kind: "video"; mediaId: string; posterMediaId: string }
  | { kind: "image"; image: ImageUse };

export type HeroButton = Toggle & { link: Link };

export type Hero = {
  headline: string;
  background: HeroBackground;
  /** Array order is display order. */
  buttons: HeroButton[];
};

export type StandardSlide = Scheduled & {
  type: "standard";
  image: ImageUse;
  tag: string;
  title: string;
  subtitle: string;
  price: string;
  bullets: string[];
  note: string;
  primary: Link;
  secondary: Link;
};

export type GiftCardSlide = Scheduled & {
  type: "giftCard";
  tag: string;
  title: string;
  subtitle: string;
  bullets: string[];
  note: string;
  primary: Link;
  secondary: Link;
};

/** One named deal within a sale, shown on the sale slide and in sale details. */
export type Offer = {
  figure: string;
  title: string;
  /** Short text for the sale slide. */
  summary: string;
  /** Longer text for sale details. */
  detail: string;
  link: Link | null;
};

export type SaleDetails = {
  dateLine: string;
  intro: string;
  sections: Array<{ heading: string; bullets: string[]; footnote: string }>;
  coupons: Array<{ tag: string; title: string; body: string }>;
  finePrint: string[];
};

export type SaleSlide = Scheduled & {
  type: "sale";
  image: ImageUse;
  badge: string;
  tag: string;
  title: string;
  offerHeadline: string;
  offerSubline: string;
  primary: Link;
  detailsButtonLabel: string;
  offers: Offer[];
  finePrint: string;
  details: SaleDetails;
};

export type PromoSlide = StandardSlide | GiftCardSlide | SaleSlide;

export type Tile = Toggle & {
  image: ImageUse;
  title: string;
  body: string;
  href: string;
};

export type TileRow = { heading: string; tiles: Tile[] };

export type ContentDocument = {
  schemaVersion: number;
  seasonalStrip: SeasonalStrip;
  hero: Hero;
  promoCarousel: { slides: PromoSlide[] };
  tileRow: TileRow;
};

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
