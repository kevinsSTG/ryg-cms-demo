import { z } from "zod";

// The content document (ADR-0002): the complete editable content of the
// landing page, validated by this one schema. It is the source of truth for
// storage, the admin's forms and the site's types.
//
// Guardrails (ADR-0003) are part of the schema: required fields, character
// limits and item counts, taken from what the ported design can hold. A
// standard slide's title and note are single lines that truncate on desktop,
// so their limits are the tightest; text that wraps gets more room.

/**
 * Bump when a change would make older stored documents invalid, and add a
 * migration from the previous version to `migrations` below.
 */
export const CURRENT_SCHEMA_VERSION = 1;

// ---------------------------------------------------------------------------
// Building blocks

const tooLong = (max: number) => `Use ${max} characters or fewer`;

/** Required text: trimmed, not empty, at most `max` characters. */
const text = (max: number) => z.string().trim().min(1, "Required").max(max, tooLong(max));

/** Text that may be left empty. */
const optionalText = (max: number) => z.string().trim().max(max, tooLong(max));

const ID_PATTERN = /^[a-z0-9-]{1,64}$/;

/** Stable item id: lowercase letters, digits and hyphens. */
const id = z.string().regex(ID_PATTERN, "Use lowercase letters, digits and hyphens");

/** The same pattern the media storage accepts. */
const mediaId = z.string().regex(ID_PATTERN, "Not a media id");

const SAFE_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

/**
 * A link target: an in-page anchor, a site path, or an http(s), mailto or tel
 * URL. Anything else (notably `javascript:`) is refused, because links are
 * rendered straight into `href`.
 */
function isSafeHref(href: string): boolean {
  if (href.startsWith("#")) return true;
  if (href.startsWith("/")) return !href.startsWith("//");
  try {
    return SAFE_PROTOCOLS.has(new URL(href).protocol);
  } catch {
    return false;
  }
}

const href = z
  .string()
  .trim()
  .min(1, "Required")
  .max(2000)
  .refine(isSafeHref, "Use a full https:// address, a path starting with /, or #");

/** A UTC instant in ISO 8601, for example `2026-12-25T08:00:00Z`. */
const instant = z.iso.datetime();

/** Requires every item in a list to have a different id. */
function uniqueIds(items: Array<{ id: string }>, ctx: z.RefinementCtx) {
  const seen = new Set<string>();
  items.forEach((item, index) => {
    if (seen.has(item.id)) {
      ctx.addIssue({ code: "custom", message: `Duplicate id "${item.id}"`, path: [index, "id"] });
    }
    seen.add(item.id);
  });
}

// ---------------------------------------------------------------------------
// Shared shapes

/** UTC ISO 8601 timestamps. `null` means open-ended. */
export const scheduleSchema = z
  .object({ startsAt: instant.nullable(), endsAt: instant.nullable() })
  .refine((s) => s.startsAt === null || s.endsAt === null || Date.parse(s.startsAt) < Date.parse(s.endsAt), {
    message: "The schedule must end after it starts",
    path: ["endsAt"],
  });

const toggle = { id, enabled: z.boolean() };
const scheduled = { ...toggle, schedule: scheduleSchema };

/** Button and link labels share one limit: the buttons are sized to their text. */
const LABEL_MAX = 24;

export const linkSchema = z.object({
  label: text(LABEL_MAX),
  href,
  newTab: z.boolean(),
});

/** Percentages from the top-left corner; maps to CSS `object-position`. */
export const focalPointSchema = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
});

/**
 * One use of an image. Alt text and focal point belong to the use, not the
 * media. Alt text is required unless the image is marked decorative.
 */
export const imageUseSchema = z
  .object({
    mediaId,
    alt: optionalText(150),
    decorative: z.boolean(),
    focalPoint: focalPointSchema,
  })
  .refine((image) => image.decorative || image.alt.length > 0, {
    message: "Describe the image, or mark it decorative",
    path: ["alt"],
  });

// ---------------------------------------------------------------------------
// Sections

export const seasonalStripSchema = z.object({
  ...scheduled,
  pillLabel: text(24),
  message: text(90),
  link: linkSchema,
});

export const heroBackgroundSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("video"), mediaId, posterMediaId: mediaId }),
  z.object({ kind: z.literal("image"), image: imageUseSchema }),
]);

export const heroButtonSchema = z.object({ ...toggle, link: linkSchema });

export const heroSchema = z.object({
  headline: text(40),
  background: heroBackgroundSchema,
  /** Array order is display order. */
  buttons: z.array(heroButtonSchema).max(4).superRefine(uniqueIds),
});

/** The text column shared by standard and gift card slides. */
const slideText = {
  tag: text(24),
  /** One line that truncates on desktop. */
  title: text(32),
  subtitle: text(30),
  bullets: z.array(text(36)).max(4),
  /** One line that truncates on desktop; hidden on phones. */
  note: optionalText(80),
  primary: linkSchema,
  secondary: linkSchema,
};

export const standardSlideSchema = z.object({
  ...scheduled,
  type: z.literal("standard"),
  image: imageUseSchema,
  ...slideText,
  /** Shown beside the subtitle when not empty. */
  price: optionalText(12),
});

export const giftCardSlideSchema = z.object({
  ...scheduled,
  type: z.literal("giftCard"),
  ...slideText,
});

/** One named deal within a sale, shown on the sale slide and in sale details. */
export const offerSchema = z.object({
  /** A short figure such as "50%". */
  figure: text(6),
  title: text(28),
  /** Short text for the sale slide. */
  summary: text(90),
  /** Longer text for sale details. */
  detail: text(200),
  link: linkSchema.nullable(),
});

export const saleDetailsSchema = z.object({
  dateLine: text(50),
  intro: text(300),
  sections: z
    .array(
      z.object({
        heading: text(80),
        bullets: z.array(text(120)).min(1).max(15),
        footnote: optionalText(200),
      }),
    )
    .max(3),
  coupons: z.array(z.object({ tag: text(40), title: text(40), body: text(200) })).max(3),
  finePrint: z.array(text(300)).max(4),
});

export const saleSlideSchema = z.object({
  ...scheduled,
  type: z.literal("sale"),
  image: imageUseSchema,
  badge: text(20),
  tag: text(24),
  title: text(60),
  offerHeadline: text(20),
  offerSubline: text(50),
  primary: linkSchema,
  detailsButtonLabel: text(LABEL_MAX),
  /** The slide lays offers out in three columns. */
  offers: z.array(offerSchema).length(3),
  finePrint: text(200),
  details: saleDetailsSchema,
});

export const promoSlideSchema = z.discriminatedUnion("type", [
  standardSlideSchema,
  giftCardSlideSchema,
  saleSlideSchema,
]);

export const tileSchema = z.object({
  ...toggle,
  image: imageUseSchema,
  title: text(28),
  body: text(100),
  href,
});

export const tileRowSchema = z.object({
  heading: text(24),
  /** Array order is display order. */
  tiles: z.array(tileSchema).max(8).superRefine(uniqueIds),
});

export const contentDocumentSchema = z.object({
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  seasonalStrip: seasonalStripSchema,
  hero: heroSchema,
  promoCarousel: z.object({
    /** Array order is display order. */
    slides: z.array(promoSlideSchema).max(8).superRefine(uniqueIds),
  }),
  tileRow: tileRowSchema,
});

// ---------------------------------------------------------------------------
// Types

export type Schedule = z.infer<typeof scheduleSchema>;
export type Link = z.infer<typeof linkSchema>;
export type FocalPoint = z.infer<typeof focalPointSchema>;
export type ImageUse = z.infer<typeof imageUseSchema>;
export type SeasonalStrip = z.infer<typeof seasonalStripSchema>;
export type HeroBackground = z.infer<typeof heroBackgroundSchema>;
export type HeroButton = z.infer<typeof heroButtonSchema>;
export type Hero = z.infer<typeof heroSchema>;
export type StandardSlide = z.infer<typeof standardSlideSchema>;
export type GiftCardSlide = z.infer<typeof giftCardSlideSchema>;
export type Offer = z.infer<typeof offerSchema>;
export type SaleDetails = z.infer<typeof saleDetailsSchema>;
export type SaleSlide = z.infer<typeof saleSlideSchema>;
export type PromoSlide = z.infer<typeof promoSlideSchema>;
export type Tile = z.infer<typeof tileSchema>;
export type TileRow = z.infer<typeof tileRowSchema>;
export type ContentDocument = z.infer<typeof contentDocumentSchema>;

export type Toggle = { id: string; enabled: boolean };
export type Scheduled = Toggle & { schedule: Schedule };

// ---------------------------------------------------------------------------
// Reading stored documents

/**
 * Upgrades a stored document from version `n` to `n + 1`, keyed by `n`.
 * Stored documents outlive schema changes (ADR-0002), so every version bump
 * adds one entry here instead of breaking older drafts and published versions.
 */
const migrations: Record<number, (doc: Record<string, unknown>) => Record<string, unknown>> = {};

/**
 * Reads a stored content document of any schema version: migrates it to the
 * current version, then validates it. Throws if the document is not an object,
 * claims a version this code does not know, or fails validation.
 */
export function parseContentDocument(raw: unknown): ContentDocument {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new Error("Content document must be an object");
  }
  let doc = raw as Record<string, unknown>;
  let version = doc.schemaVersion;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    throw new Error(`Content document has no valid schemaVersion (got ${JSON.stringify(version)})`);
  }
  if (version > CURRENT_SCHEMA_VERSION) {
    throw new Error(`Content document has schemaVersion ${version}; this code reads up to ${CURRENT_SCHEMA_VERSION}`);
  }
  while (version < CURRENT_SCHEMA_VERSION) {
    const migrate = migrations[version];
    if (!migrate) throw new Error(`No migration from schemaVersion ${version}`);
    doc = { ...migrate(doc), schemaVersion: version + 1 };
    version += 1;
  }
  return contentDocumentSchema.parse(doc);
}
