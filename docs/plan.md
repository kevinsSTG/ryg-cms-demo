# Project plan

Written 2026-12-02 at the end of planning, before any code existed. Vocabulary is defined in [`CONTEXT.md`](../CONTEXT.md). The reasoning behind the larger decisions is in [`docs/adr/`](./adr/); this file holds scope, the design source, the content model sketch and the build order.

## What we are building

A demo of a marketing landing page for Redtail Golf Center (RYG Golf, LLC) driven by a custom admin. An editor can:

- edit the seasonal strip, turn it on or off, and give it a schedule;
- edit the hero headline and hero buttons, and replace the hero background;
- edit promo slides, turn them on or off, reorder them, and schedule them;
- edit tiles, turn them on or off, reorder them, and replace their images and alt text;
- preview every change before publishing it.

It starts as a demo. Some of the code may carry into the real build, which is planned for Azure.

### Demo script

The design contains the same page in three content states. The demo is moving the site between them from the admin, with no code change:

1. The published page matches the **Option 1** artboard.
2. Drag the gift card slide to first place. The preview matches the **Giftcard** artboard. Publish.
3. Enable the sale slide with a schedule ending December 24 and turn the seasonal strip off. The preview matches the **Holiday sale** artboard. Set the preview date to December 26 and the sale is gone. Publish.
4. Replace a tile's image, set its alt text and focal point.
5. Revert, then demo reset.

## Stack

Versions are the latest published on 2026-12-02; the machine has Node 22.19.0 and pnpm 10.34.9.

| Part | Choice | Version seen |
|---|---|---|
| Framework | Next.js, App Router, TypeScript, one app | next 16.5.0, react 19.3.1 |
| Styling | Tailwind, no shadcn/ui (ADR-0007) | tailwindcss 4.3.5 |
| Database | SQLite through Drizzle (ADR-0006) | drizzle-orm 0.45.4, drizzle-kit 0.31.11, better-sqlite3 13.2.0 |
| Schema and validation | Zod | zod 4.6.7 |
| Reordering | dnd-kit, the `@dnd-kit/react` line | @dnd-kit/react 0.5.3 |
| Image resizing | sharp | sharp 0.35.6 |

The SQLite driver is `better-sqlite3` (chosen in step 2; pnpm 10 needs it listed under `onlyBuiltDependencies` in `pnpm-workspace.yaml`). For dnd-kit, step 3 chose `@dnd-kit/react`: on 2026-12-02 the dnd-kit docs recommend it for React and label `@dnd-kit/core` with `@dnd-kit/sortable` (last published December 2024) "Legacy".

Installed at scaffold (2026-12-02): next 16.5.0, react 19.3.1, tailwindcss 4.3.3 through `@tailwindcss/turbopack`, TypeScript 5.9.3 (chosen by `create-next-app`), and Vitest 5.1.2 for unit tests. Added in step 2: zod 4.6.7, drizzle-orm 0.45.4, better-sqlite3 13.2.0, and drizzle-kit 0.31.11 for generating migrations. Added in step 3: @dnd-kit/react 0.5.3 (no build scripts, so no `pnpm-workspace.yaml` entry). Added in step 5: sharp 0.35.6, moved in `pnpm-workspace.yaml` from `ignoredBuiltDependencies` to `onlyBuiltDependencies` (its prebuilt Windows binary loads either way). `create-next-app` turned on Cache Components and Partial Prefetching; see ADR-0004 for what that means for the landing page.

## Design source

The design is a Design canvas artifact titled "Redtail Landing Refresh".

- Kevin's readable copy: https://claude.ai/artifact/9oRFJyk1XzX5oh8SiYH7RE (version `1796255194-0901` was read on 2026-12-02).
- The original, https://claude.ai/artifact/2apqKdoNfyy2TFLzMi6cSZ, is owned by someone else and could not be read.

Kevin chose **Option 1**. The canvas has 14 artboards; only these five matter. They live under `project/` in the artifact:

| Artboard title | File | Use it for |
|---|---|---|
| Option 1 | `project/Alt.dc.html` | The source of truth for the desktop layout (1440px). Seasonal strip on; slides in the order clinics, junior camps, gift card. |
| Option 1 - Giftcard | `project/Option1B.dc.html` | The slide order only: gift card first. Its hero and top area are an older treatment and must not be ported. |
| Option 1 - Holiday sale | `project/Option1C.dc.html` | The sale slide (first in the carousel), the taller carousel, and the sale details markup. The seasonal strip is absent in this state. |
| Option 1 - Holiday sale (modal) | `project/Option1CDetails.dc.html` | The same page with sale details open. |
| Option 1 — Mobile | `project/Option1Mobile.dc.html` | The 390px layout. |

In Claude Code, read them with the Artifact tool: `action: "read"`, the copy's URL, and `paths` set to the file list. Fetch a media file by passing its 32-character id as `path`.

### Format notes

- `.dc.html` is a design component format, not a web page to copy verbatim. Styles are inline on every element, with a small `<style>` block for hover states and a few helper classes.
- `{{name}}` placeholders are filled by a `renderVals()` method in a script block at the bottom of each file. `<sc-if>` and `<sc-for>` are conditionals and loops. The promo slide data is in that script block, not in the markup.
- Fonts (Google Fonts): Bebas Neue, Cormorant Garamond italic 500, Inter 400–700.
- Colours: accent `#C0281B`; link red `#A82B1B` (hover `#7E1F13`); ink `#141714` and `#26292B`; near-black `#16181A`; slate `#3A4046`; page background `#F2F5F7`; borders `#C9CED4` and `#D8DDE2`; muted text `#5A5E61` and `#5C6166`.

### Sections of Option 1, top to bottom

| Section | Content in the design | In the admin for the demo |
|---|---|---|
| Seasonal strip | Pill label "Holiday sale", message, link "See the sale" | Edit, enabled, schedule |
| Top bar and slide-out menu | Menu button, logo and "RedTail" wordmark, award line; 12 menu links | Fixed in code |
| Hero | Blurred looping video with poster, headline "Raise Your Game™", three hero buttons | Headline and buttons editable; background replaceable |
| Promo carousel | Three promo slides shown one at a time, arrows and dots | Edit, enabled, reorder, schedule |
| Tile row ("At Redtail") | Five tiles: image, title, one-line description, link | Edit, enabled, reorder, image and alt text |
| Visit strip | Address, hours, phone, email, reviews | Fixed in code |
| Footer | Logo, six links, copyright line | Fixed in code |

The right-hand column was proposed by Claude and not discussed further.

### Things in the design that affect the build

- **Three slide layouts.** Standard slide, gift card slide (the illustrated card is drawn in markup, not an uploaded image) and sale slide.
- **Carousel height depends on content.** The carousel is 360px tall in Option 1 and 548px for every slide when a sale slide is present. Decide the rule when porting; "as tall as the tallest visible slide layout" matches the artboards.
- **The sale appears in two places with different copy.** The sale slide shows three offers with short text; sale details shows the same three offers with longer text, in a different order, and a slightly different figure ("50%" versus "50% BONUS").
- **Sale details is structured content.** Header pill and date line, title, introduction, three offers, two sections each with a heading and bullet list, printable coupons, fine print, and a contact footer with two buttons.
- **The hero is a video, not an image.** It is decorative (`aria-hidden`), blurred, and plays at 0.6× speed. It has no alt text.
- **Images are hand-cropped.** Photos fill fixed frames with `object-fit: cover`, and the promo photo sets a crop position by hand. Replacing an image needs a focal point.
- **Zero or one visible slide.** The carousel overlaps the bottom of the hero, and the hero reserves space for it. Decide what happens when no slide is visible, and hide the arrows and dots when only one is.
- **Placeholders.** `[Sale dates]` in the seasonal strip and `[PRICE]` on the junior camps slide. Most links are `#`. All three hero buttons point at the same test URL, `https://app-myredtail-test.azurewebsites.net/account/schedule`.
- **Desktop and mobile differ in copy in places.** Tile alt text and the visit strip's link labels are not identical between the two artboards. Use the desktop copy for seed content.

### Media in the design

Referenced as `/_blob/<id>` inside the artifact.

| Id | What it is |
|---|---|
| `4f9ab5d49c659daa661d3f666070597c` | Logo mark in the top bar |
| `de6061d78067a66bd2d9343a0ad9ec62` | Redtail logo: footer and the illustrated gift card |
| `08594054a000285ee872570bb4de645a` | Hero video |
| `37150fd5b13bfced69a66d0f101de481` | Hero video poster |
| `5701122dac5afad9402730a2efdba29a` | Standard slide photo: Intro to Golf Clinics |
| `93cdb344c7a8e03edb7fc909b7670642` | Junior Summer Camps slide photo and Junior Programs tile |
| `8c33b8652a2e551c960a2de47cc03bca` | Sale slide photo: the pro shop |
| `877e2b5abfb6e4e3963bfe2bb09b383d` | Tile: Our Instructors |
| `532d77abb6b4126e50a38ce23a3778e3` | Tile: Custom Fitting |
| `3524381fec9586f000f1b8801a5d7707` | Tile: Lessons |
| `338efdcccdbd8eb450bb11d2e37dc827` | Tile: Tee Times |
| `ceb68821e5cc6a1bc9b0d3d4def85dea` | Thumbnail in the Giftcard artboard's older hero button. Not needed. |

## Content model sketch

A starting point, not a specification. The Zod schema becomes the source of truth once written (ADR-0002).

```ts
type Toggle = { id: string; enabled: boolean };
type Schedule = { startsAt: string | null; endsAt: string | null }; // UTC ISO 8601; null = open-ended
type Scheduled = Toggle & { schedule: Schedule };
type Link = { label: string; href: string; newTab: boolean };
type ImageUse = {
  mediaId: string;
  alt: string;                         // required unless decorative
  decorative: boolean;
  focalPoint: { x: number; y: number }; // percentages, maps to CSS object-position
};

type ContentDocument = {
  schemaVersion: number;
  seasonalStrip: Scheduled & { pillLabel: string; message: string; link: Link };
  hero: {
    headline: string;
    background:
      | { kind: "video"; mediaId: string; posterMediaId: string }
      | { kind: "image"; image: ImageUse };
    buttons: Array<Toggle & { link: Link }>; // array order is display order
  };
  promoCarousel: { slides: PromoSlide[] };   // array order is display order
  tileRow: { heading: string; tiles: Tile[] };
};

type PromoSlide = StandardSlide | GiftCardSlide | SaleSlide; // discriminated on `type`

type StandardSlide = Scheduled & {
  type: "standard";
  image: ImageUse;
  tag: string; title: string; subtitle: string; price: string;
  bullets: string[];                   // up to 4
  note: string;
  primary: Link; secondary: Link;
};

type GiftCardSlide = Scheduled & {
  type: "giftCard";
  tag: string; title: string; subtitle: string;
  bullets: string[]; note: string;
  primary: Link; secondary: Link;
};

type SaleSlide = Scheduled & {
  type: "sale";
  image: ImageUse;
  badge: string;                       // "THROUGH DEC. 24"
  tag: string; title: string;
  offerHeadline: string;               // "UP TO 50% OFF"
  offerSubline: string;
  primary: Link;
  detailsButtonLabel: string;
  offers: Offer[];                     // exactly 3 in the design
  finePrint: string;
  details: SaleDetails;
};

type Offer = { figure: string; title: string; summary: string; detail: string; link: Link | null };

type SaleDetails = {
  dateLine: string;                    // "Now through December 24, 2026"
  intro: string;
  sections: Array<{ heading: string; bullets: string[]; footnote: string }>;
  coupons: Array<{ tag: string; title: string; body: string }>;
  finePrint: string[];
};

type Tile = Toggle & { image: ImageUse; title: string; body: string; href: string };
```

Choices embedded in the sketch, all proposed by Claude:

- The seasonal strip and each promo slide carry their own schedule. Sale details belongs to its sale slide. A single "campaign" switch that drives the strip and a slide together is a possible later refinement.
- Tiles and hero buttons can be turned off but are not scheduled.
- Alt text and focal point belong to the use of an image, not to the media file.

## Admin and preview

- **Layout.** Split screen: the form on the left, an iframe of the real landing page rendered from the draft on the right. An iframe is required because the page's breakpoints respond to the iframe's width, so phone, tablet and desktop toggles show the real layout.
- **Saving.** Edits autosave to the draft after a short pause, then the iframe refreshes. Saving never changes what visitors see.
- **Publishing.** One Publish button for the whole page, plus Revert and Demo reset.
- **Preview date.** A control that sets the moment the preview pretends it is.
- **Item state.** Each scheduled item shows its state at the preview date: visible, off, starts later, or ended.
- **Slide forms.** The form's fields change with the slide's layout.
- **Guardrails.** Required fields, character limits taken from what the design can hold, and minimum and maximum counts. Alt text is required unless the image is marked decorative.

## Media

- Images are resized on upload and their dimensions stored, to prevent layout shift.
- Video is stored as uploaded, with a size limit and no processing.
- Media that is in use cannot be deleted.
- The design's media is downloaded into the repo and loaded as seed media.

## Planned for, not built

| Concern | In the demo | Later | The seam built now |
|---|---|---|---|
| Auth and roles | A fixed demo editor who can do everything | Sign-in (expected Entra ID); editor versus publisher | `requireEditor()` on every write and draft read; a separate check on publish (ADR-0005) |
| Audit | Not shown in the UI | Who changed what | Each published version records editor and time |
| Media storage | Local folder | Azure Blob Storage | One media-storage module |
| Database | SQLite file | Postgres or Azure SQL | One content-store module (ADR-0006) |
| Caching | Rendered on every request | Cache with invalidation on publish and at schedule boundaries | The site reads content through one function (ADR-0004) |
| Concurrent editing | Last write wins | Conflict detection | None yet |

## Suggested code layout

```
src/
  app/
    (site)/page.tsx          public landing page
    admin/                   admin UI, including the preview route
      actions.ts             server functions (saveDraft, publishDraft, revertDraft, demoReset, deleteMedia);
                           each calls requireEditor(), or requirePublisher() to publish or demo reset
      media/route.ts         uploads (a route handler: server functions take at most 1 MB)
    preview/page.tsx       the preview: the landing page rendered from the draft
      data.ts                draft and media reads for server components
  content/
    schema.ts                Zod schema for the content document
    resolve.ts               resolveContent(document, now)
    store.ts                 draft, publish, revert, reset; the only code that touches the database
    seed.ts                  seed content
  media/storage.ts           the only code that touches media files
  auth/require-editor.ts     requireEditor() and the publish check
  components/site/           one component per page section
  components/admin/          the draft editor: section forms, fields, sortable list, autosave
```

## Decisions made while porting (build step 1)

Made by Claude during the port on 2026-12-02; none was discussed with Kevin.

- **Where things live.** The five design files are in `design/project/`. Content media is in `seed/media/`, named by the design's blob ids, which are also the seed's media ids. The two logos are site chrome, not content, so they are in `src/components/site/brand/`. Media is served from `/media/<id>` by a route handler with HTTP Range support (needed to seek in, and in Safari to play, video), reading through `src/media/storage.ts`.
- **Breakpoint.** The Mobile artboard's layout applies below 1024px (`lg`), the desktop layout from 1024px. The promo arrows sit beside the slide from 1280px (`xl`); below that there is no room, so they sit either side of the dots, as on the Mobile artboard.
- **Carousel height.** Every slide sits in one grid cell, so the carousel is always as tall as its tallest visible slide, at every width, and does not jump between slides. Standard and gift card slides are at least 360px (desktop) or 560px (phone); the sale slide is at least 548px. This reproduces both artboards.
- **No visible slide.** The carousel is not rendered and the hero stops reserving space for it. With one slide, arrows and dots are hidden.
- **Offers have one figure and one order.** The sale slide and sale details show the offers in the same (array) order with the same figure. This departs from the modal artboard, which reorders them and writes "50% BONUS" where the slide says "50%". Each offer still has a short `summary` for the slide and a longer `detail` for sale details.
- **Sale details** is a native modal `<dialog>`. Its contact footer is fixed in code; its "Shop the sale" button reuses the slide's primary link. "Print this coupon" prints only that coupon.
- **Fixed-in-code copy uses the fuller version.** The phone menu shows the desktop's twelve links (the Mobile artboard omits "Men's club" and "Women's clubs"). "Get directions" links to Google Maps (the desktop artboard has `#`).
- **Hero video** starts from script, not the `autoplay` attribute, because React does not server-render `muted` and browsers block unmuted autoplay. It stays on its poster when the visitor prefers reduced motion.
- **`resolveContent` was pulled forward** from step 2 with its tests, because the seed contains a disabled sale slide that the page must hide.

## Decisions made while building the content store (build step 2)

Made by Claude on 2026-12-02; none was discussed with Kevin.

- **Where things live.** `src/content/schema.ts` is the Zod schema and the source of every content type (`types.ts` is gone; `ResolvedContent` moved to `resolve.ts`). `src/content/tables.ts` holds the Drizzle tables; `src/content/store.ts` is the only code that imports it. The database is `data/redtail.db` (git-ignored), or the file named by `CONTENT_DATABASE_PATH`. Migrations are generated into `drizzle/` with `pnpm db:generate` after changing `tables.ts`, committed, and applied whenever the store opens.
- **Tables.** `draft` (always one row), `published_versions` (append-only; the highest id is the newest; records the publisher's id and name and the time) and `media` (id, name, content type, width, height, byte size). Documents are stored as JSON text and validated on the way in and out.
- **The store's interface is async** although better-sqlite3 is synchronous, so the Postgres or Azure SQL swap (ADR-0006) does not change callers. `openContentStore(":memory:")` gives tests a throwaway store; `contentStore()` is the app's shared one.
- **An empty database seeds itself** on first open: the seed becomes the draft and the first published version (published by "Seed content"), and the seed media rows are inserted. A fresh checkout therefore needs no setup step.
- **The stored draft is always valid.** `saveDraft` rejects a document the schema refuses and keeps the previous draft, so the preview can always render it and Publish never meets an invalid draft. Step 3's autosave must therefore validate on the client and save only valid documents, showing errors for the rest.
- **The store does not authorise.** Server functions call `requireEditor()` before calling the store (ADR-0005); `publish` and `demoReset` take the acting editor and record it.
- **Demo reset** replaces the draft with the seed and publishes the seed as a new version, so history is kept. It re-adds missing seed media rows but leaves uploaded media alone; step 6 decides whether it should remove uploads. (Step 6: it does.)
- **Older documents stay readable.** Stored documents are read through `parseContentDocument`, which migrates by `schemaVersion` and then validates (ADR-0002). There is one version so far, so the migration table is empty.
- **Guardrails, estimated from the ported layout**, are in `schema.ts`: for example a standard slide's title is at most 32 characters (one line that truncates), bullets at most four of 36 characters, alt text at most 150 and required unless decorative, a sale slide has exactly three offers, at most eight slides and eight tiles, item ids unique within each list, schedules end after they start and are UTC ISO 8601 with a `Z`. Link targets must be `#…`, a path starting with `/`, or an http(s), mailto or tel URL; anything else, notably `javascript:`, is refused. Text is trimmed. Adjust the limits if real content needs more room.
- **The media table is not yet used by the media route.** `/media/<id>` still finds files by id in `seed/media/`. Step 5 connects uploads, the table and storage. (Done in step 5.)

## Decisions made while building admin editing (build step 3)

Made by Claude on 2026-12-02; none was discussed with Kevin.

- **Where things live.** The admin is `/admin` (`src/app/admin/page.tsx`). Its only server function so far, `saveDraft`, is in `src/app/admin/actions.ts`. Server components read the draft and the media table through `src/app/admin/data.ts`, whose functions await `connection()` and then `requireEditor()`, so step 4's preview gets both by calling them. The seam is `src/auth/require-editor.ts`: `requireEditor()` returns the fixed demo editor `{ id: "demo-editor", name: "Demo editor" }`, and `requirePublisher()` is the separate publish check, unused until step 4. The editor is in `src/components/admin/`: `draft-editor.tsx` is the only client boundary; there is one form per page section, shared fields in `fields.tsx`, and pure, tested helpers in `document-edits.ts` and `limits.ts`.
- **The editor holds the whole draft.** It keeps the content document in client state and validates it with `contentDocumentSchema` on every change. Autosave sends the whole document 800 ms after the last change, and only while it is valid (the store refuses anything else). So while any field is invalid nothing is saved, including valid changes elsewhere. The header then says "Not saved: N fields need fixing" with a Show button that opens the item holding the first problem and focuses it, and the item's row shows how many fields it has to fix. Leaving the page with unsaved changes asks first. Saving returns only a result; it does not re-render the page. Saving the valid parts separately was rejected: with one document it would make "what is in the draft?" hard to answer.
- **Guardrails are read from the schema, never repeated.** Fields take their character limit and whether they are required from the Zod string schema (`minLength`, `maxLength`), and lists take their counts through `z.toJSONSchema`. Counts are shown for text limited to 300 characters or fewer, so not for links. Text allowed more than 60 characters gets a text area. The schema's length messages now read "Use N characters or fewer". A value that breaks two rules (an empty link is both missing and not a link) counts as one field to fix.
- **Errors show as soon as a value breaks a rule**, not on blur, because there is no submit button and the content always starts valid, so every error follows the editor's own change.
- **Reordering.** Hero buttons, promo slides and tiles are sortable lists with a drag handle. With the handle focused, Space picks an item up, the arrow keys move it, Space drops it and Escape cancels; dnd-kit's defaults announce each step to screen readers. Each list has its own drag-and-drop context. Bullets, sale details sections, coupons and fine print can be added and removed but not reordered.
- **Adding and removing items.** Hero buttons can be added (up to four) and deleted; a new one starts enabled and empty, so the draft does not save until it has a label and a link. Promo slides and tiles can be duplicated and deleted but not created from nothing, because they need an image and uploads come in step 5. A duplicate is placed after its original, starts switched off, keeps the original's image and schedule, and gets the id `<id>-copy` (then `-copy-2`, …). Deleting a hero button, slide or tile asks in a dialog first; bullets, sections, coupons and fine-print paragraphs are removed without asking. A sale slide always has exactly three offers. Item ids are never shown.
- **What the forms cover.** Every editable field of the seasonal strip, hero headline and hero buttons, the three slide layouts including sale details, and the tile row. Alt text and the decorative flag are editable now, because they are plain fields with a guardrail; replacing an image and setting its focal point come with uploads in step 5. The hero background is shown, not editable. Fields without a form (schedules, ids, focal points, the hero background) pass through every edit unchanged.
- **Times in the admin are shown in `America/Los_Angeles`** (ADR-0004), for example "Draft saved Dec 2, 4:59 PM", which also makes the server and the browser render the same text. The constant is in `save-status.tsx` for now; move it to a shared module when step 5 needs it for schedules.
- **Layout.** One column (at most 768px) with jump links to the four sections, under a sticky dark header holding the save status and a "Published page" link. Step 4 should place this column beside the preview. Below 640px the list rows wrap their switch and actions under the name and hide the layout badge.

## Decisions made while building draft, publish and preview (build step 4)

Made by Claude on 2026-12-02; none was discussed with Kevin.

- **Where things live.** The preview is `/admin/preview` (`src/app/admin/preview/page.tsx`): the real `LandingPage` rendered from `resolveContent(draft, now)`, reading the draft through `readDraft()`, rendered on every request and exporting `instant = false` like the other pages. Step 5's preview date replaces the `new Date()` marked there. `publishDraft` (calls `requirePublisher()` and passes the returned editor to the store) and `revertDraft` (calls `requireEditor()`) sit beside `saveDraft` in `src/app/admin/actions.ts`. In `src/components/admin/`: `preview-pane.tsx` (the iframe and device widths), `preview-bridge.tsx` (runs inside the preview page), `preview-messages.ts` (what the two say to each other), `devices.ts`, and `publish-controls.tsx`. The admin's timezone and time format moved from `save-status.tsx` to `time.ts`. `src/content/same-content.ts` compares two content documents.
- **How the preview follows the draft.** Each time a save lands, the editor announces the draft's save time on a `BroadcastChannel`, and a preview showing an older draft calls `router.refresh()`. That re-renders the server components without reloading, so the preview keeps its scroll position and client state (the carousel's current slide, open sale details). The iframe reports back which draft it rendered: if a save landed while it was still loading, the editor announces again, and the preview toolbar shows "Updating…" until it has caught up. A preview opened in its own tab (the toolbar's open-in-new-tab button) follows saves the same way and carries a "Preview of the draft" badge. The preview always shows the stored draft, so while a field is invalid it keeps showing the last valid draft.
- **Links in the preview open in a new tab**, so clicking one does not take the preview away from the draft. In-page `#` links, links already set to open a new tab, and `mailto:`/`tel:` links behave as usual.
- **Device widths.** Phone 390px, Tablet 768px and Desktop 1440px, Desktop by default and not remembered between visits. The iframe is given the device's width in CSS pixels, so the site's breakpoints respond to it, and is scaled down (never up) to fit the pane; its height fills the pane, so the page scrolls inside the frame. Two consequences: on Desktop the frame's viewport is taller than a 1440×900 screen, so the hero is taller than on a laptop (the site's CSS caps it at 1080px); and Tablet shows the phone layout, because the site switches at 1024px. A 1280px "Laptop" width would show the layout with the promo arrows beside the slide, if wanted.
- **Unpublished changes.** The server compares the stored draft with the newest published version, ignoring key order, when the admin loads and after every save, publish and revert. The header shows "Unpublished changes" (which also counts edits not saved yet) or "No unpublished changes", with the published version, its time and publisher on hover; the editor's introduction names the version visitors see.
- **Publish** sends no document; it publishes the draft as stored. So it is enabled only when every change is saved, the draft is valid and there are unpublished changes; otherwise its tooltip says why. It does not ask for confirmation, to keep the demo script quick; the header says "Published as version N" for six seconds. It does not call `refresh()` or `revalidatePath()`: the landing page is never cached (ADR-0004), and the editor updates itself from what `publishDraft` returns.
- **Revert** asks in a dialog first. It returns the reverted draft, which replaces the editor's client state, and the editor tells autosave that this is what is stored (`reset`), so nothing is saved again. While it runs, autosave is paused, so a save still waiting for its 800 ms cannot overwrite the reverted draft, and the form is inert. A save already sent lands first, because Next.js sends server functions one at a time, and the answer to any save sent before the reset is ignored. Revert is offered whenever the editor's draft, saved or not, differs from the published version, including while fields are invalid, so it is also the way out of a draft that cannot be fixed. Expanded items stay expanded. Re-keying the editor on the draft's save time was rejected because it would collapse every item and reload the preview.
- **Layout.** From 1024px the editor column is `clamp(440px, 40vw, 640px)` wide on the left and the preview fills the rest, sticky under the header. The header holds the save status, the publish state, Revert, Publish and the "Published page" link. Below 1024px a second header row holds an Edit / Preview switch with Revert and Publish, and the editor and preview take turns; below 640px the publish state is hidden.
- **Concurrent editing** is still last write wins (see "Planned for, not built"): Publish publishes whatever draft is stored, including one another tab saved.

## Decisions made while building schedules and media (build step 5)

Made by Claude on 2026-12-02; none was discussed with Kevin.

- **Where things live.** `itemState(item, now)` in `src/content/resolve.ts` gives a scheduled item's state (visible, off, starts later, ended); `isVisible` is defined from it, so the editor's states and the page cannot disagree. `src/content/media-use.ts` lists the media a document uses. The store gained `getMedia`, `addMedia` and `deleteMedia`. In `src/media/`: `limits.ts` (accepted formats and sizes, shared by the admin and the server), `upload.ts` (sharp processing), `storage.ts` (seed folder and uploads folder) and `summary.ts` (what the admin is told about a media file). Uploads go to `POST /admin/media` (`src/app/admin/media/route.ts`); `deleteMedia` is a server function beside the others. `src/auth/same-origin.ts` is the origin check for route handlers. In `src/components/admin/`: `schedule-fields.tsx` (the date-time input, schedule fields and the item state badge), `preview-date-control.tsx`, `image-field.tsx` (replace, focal point, alt text), `media-picker.tsx` (the media library dialog), `upload-media.ts`, and the timezone conversion in `time.ts`.
- **Schedules** are entered as wall-clock time in the business's timezone (`America/Los_Angeles`, ADR-0004) in native `datetime-local` inputs, whatever the editor's computer is set to, and stored as UTC ISO 8601 without milliseconds. Across daylight-saving changes a time that happens twice (1:30 AM on the November night) means the first one, and a time that never happens (2:30 AM on the March night) moves forward by the gap, as calendars do; the second 1:30 AM cannot be entered. Each field reads its value back in full ("Hidden from Fri, Dec 25, 2026, 12:00 AM PST"). The end is exclusive, as `resolveContent` has it since step 1, so the group's hint says to end an item at 12:00 AM the next day to show it through a whole day; for the demo script's sale "ending December 24" that is Dec 25, 12:00 AM. Half-typed dates are not saved (a year typed digit by digit passes through 0002, 0020 and 0202); only years 2000 to 2999 are taken. Starts and Ends are stacked, because side by side the inputs were too narrow to show the time, and the Schedule group comes first in the seasonal strip's and each slide's form, next to the switch it works with.
- **Item states** are shown only for scheduled items (the seasonal strip and promo slides) as a badge: Visible, Off, Starts later, Ended, with the time in the tooltip and for screen readers. Off wins over the schedule. They follow the preview date, or now when none is chosen (re-checked every 30 seconds). In list rows the name now has the first line to itself, with the layout, state and "to fix" badges under it; when a row is narrower than 448px the word "Enabled" beside its switch is hidden (a container query), because with the badges the name had no room left at the narrowest editor width.
- **The preview date** is a button in the preview's toolbar showing "Now" or the chosen moment, opening a small panel with a date-time input and Back to now. While a date is chosen the editor also says so above the sections, with Back to now, so a phone in the Edit view knows why items say Ended. It travels in the preview's URL as `?at=<ISO instant>`, read by the preview page from `searchParams`. The editor sends a new date only to the preview in its own iframe (postMessage, after 250 ms without change), and the preview bridge moves there with `router.replace(…, { scroll: false })`: a soft navigation that keeps the scroll position and client state, as checked in a browser. Previews opened in other tabs keep the moment their URL names (their badge says which), and the toolbar's open-in-new-tab link carries the current date. The preview date is not saved or remembered between visits.
- **Uploads** use a route handler, not a server function, because server functions accept 1 MB per request by default. It calls `requireEditor()` and also checks the request's `Origin`, which Next.js does for server functions but not for route handlers; without it, once sign-in uses cookies, any site could post files to the admin. The format is decided from the bytes, not the browser's claim: images through sharp (JPEG, PNG, WebP or AVIF; no SVG, GIF or HEIC), videos by their signature (MP4 but not QuickTime, or WebM). Images are turned upright, scaled down to fit 2560px on the longer side, stripped of metadata such as GPS, and re-encoded as WebP at quality 85; the stored width and height are the result's. Videos are stored as uploaded, with the width and height the editor's browser measured. Limits: 25 MB per image, 50 MB per video. A media id is 32 random hex characters, like the design's blob ids, and the name is the file name without its extension. Uploaded files are written to `data/media/` (or `MEDIA_DIRECTORY`), git-ignored like the database. Uploading from a slot chooses the new file for it straight away.
- **Serving media.** `/media/<id>` now looks the id up in the media table (unknown ids are 404) and then reads the file from the uploads folder or `seed/media/`. The file stream is built by hand instead of with Node's `Readable.toWeb`, which threw an uncaught `ERR_INVALID_STATE` whenever a browser cancelled a media request (video seeking, video thumbnails); it showed in the `next start` log during this step and was probably there since step 1.
- **The media library** opens from each image or video slot: newest first, the current file marked, an Upload button and drag-and-drop. Uploads nothing uses can be deleted after an inline confirmation. In use means the editor's draft (saved or not), the stored draft or the newest published version; older published versions are not considered, since nothing restores them. Seed media is never deleted, because a demo reset needs it.
- **Replacing an image** clears its alt text, recentres its focal point and moves focus to the alt text, because both belonged to the old picture; the draft then does not save until the alt text is written or the image is marked decorative. This is step 4 of the demo script.
- **Focal point.** Click or drag on the uncropped image, or type Across and Down percentages (the keyboard way). Small previews show the crop in desktop and phone frames whose proportions come from the site's CSS (`CROP_FRAMES` in `image-field.tsx`); the preview beside the form shows the real result once the draft saves.
- **Hero background** has a Video / Image switch. A video background has a video and a poster image, each chosen from the library. Switching to Image turns the poster into the image, marked decorative like the video; switching back restores the video used before in that visit, or else the newest video in the library. An image background is shown sharp, not blurred like the video: the site component from step 1 does that, and it was not revisited.
- **Upload file access carries `turbopackIgnore` comments**, because the uploads folder is only known at run time and otherwise `next build` traces the whole project into the server output.

## Decisions made while polishing the demo (build step 6)

Made by Claude on 2026-12-02; none was discussed with Kevin.

- **Where things live.** `demoReset` is a server function in `src/app/admin/actions.ts`. It calls `requirePublisher()`, like `publishDraft`, because it publishes, and passes the editor it returns to the store as the publisher (ADR-0005). The store's `demoReset(by)` now returns the new draft, the new published version and the uploads it forgot. In `src/components/admin/publish-controls.tsx`, the More menu and a `ConfirmDialog` shared by Revert and demo reset; the editor's handling is `runDemoReset` in `draft-editor.tsx`.
- **Demo reset deletes every upload** (open question 18). Once the draft and the newest published version are the seed, nothing the media library considers uses an upload, so it deletes them all, rows and files, in the same step; seed media stays. A demo reset is meant to put the demo back where it started, and leftover test uploads in the library would show it had not. Consequences: published versions older than the reset that used an upload lose that file (see question 16); a file that cannot be removed is left on disk and logged, while its row is gone, so `/media/<id>` already answers 404; and another admin tab still holding a draft that uses a deleted upload can save it, showing a missing image until that slot is changed (concurrent editing is last write wins, as before).
- **Where the button is.** Demo reset sits in a More actions menu (the ⋯ button after Publish), not as a third button in the header: it is rare, destructive and only for demos, and the phone header row had no room for it. Below 640px, where the header hides the "Published page" link, the menu also holds that link, which phones lacked since step 4. The menu is a native popover (`popover`, `popovertarget`), so it sits in the top layer and closes on Escape or a click elsewhere; it is placed under its button as it opens.
- **Confirmation.** It always asks first, in a dialog saying that the draft and the published page go back to the seed content, published straight away, and how many uploads are deleted. It is offered whenever nothing else is running, even with no unpublished changes, because the published page may not be the seed.
- **After a demo reset** the editor takes the new draft the way it takes a reverted one: autosave is paused and the form inert while it runs, then autosave is told the seed is what is stored, so nothing is saved again; the media library forgets the deleted uploads; the preview follows the new save time and refreshes in place. The header says "Demo reset: the seed content is published as version N". The preview date is left as it was. Expanded items stay expanded.
- **Seed alt text** (open question 11). The design's photos are stock pictures, and four of the design's alt texts describe pictures the design does not have: the clinics slide and the Lessons tile both said "Instructor coaching a small group on the putting green" (the photos are a golfer silhouetted at sunset, and irons and balls on grass), the Custom Fitting tile said "Golfer hitting from a TrackMan-equipped range bay" (a club head behind a ball on the fairway), and the sale slide said "Clubs, bags and apparel in the Redtail pro shop" (the outside of a red-roofed building). The photos stay and the seed's alt text now describes them; real photos will come with their own. Documents already stored keep the old text until a demo reset or an edit (`data/redtail.db` has been reset).
- **Seasonal strip and sale slide on phones** (open questions 8 and 9) were left as they are: each fix needs a design decision (a phone message, or a compact sale layout or a carousel height that follows the slide), not a one-line change.
- **The demo script and the switched-off sale slide.** The seed keeps the sale slide first in the list, switched off, so that enabling it in step 3 puts it first, as on the Holiday sale artboard. In step 2 the gift card is therefore dropped just below the sale slide, which makes it first among the visible slides; dropped above the sale slide, step 3 also needs the sale slide dragged back to the top. After step 3 the slides run sale, gift card, clinics, junior camps; the artboard has sale, clinics, junior camps, gift card. Only the first slide shows, so the pages look the same. `README.md` gives the clicks for each step.

## Build order

1. **Scaffold and static port.** Create the app. Download the design's media. Port Option 1 to section components with hard-coded seed content, using the Mobile artboard for small screens. Done when the page matches Option 1 at 1440px and the Mobile artboard at 390px. **Done 2026-12-02**, checked in a browser at 1440px and 390px. The Holiday sale state and sale details were also checked by editing the seed by hand.
2. **Schema, store and resolve.** Write the schema, the tables (draft, published versions, media), the seed, and `resolveContent` with tests. The landing page renders the published version on every request. Done when the three artboard states can be reproduced by changing stored data alone. **Done 2026-12-02.** Tests publish each state and resolve it (`src/content/store.test.ts`), and each state was also checked in a browser at 1440px after writing it straight into the SQLite rows.
3. **Admin editing.** Forms for the seasonal strip, hero, the three slide layouts and tiles; enable and disable; reorder; guardrails; autosave to the draft. Every write calls `requireEditor()` from the first server function onward. **Done 2026-12-02.** Unit tests cover the editing helpers, the limits read from the schema and `saveDraft` (including that a refused `requireEditor()` leaves the draft alone). In a browser at 1280px and 390px, under `next start`: editing, field errors and counts, Show, autosave into the SQLite draft with the published version unchanged, keyboard and pointer reordering, duplicate, delete, adding a hero button, a `javascript:` link refused, the alt-text rule, and schedules written straight into the draft surviving edits to the same items. They ran under `next start` because the `next dev` server running at the time returned 500 for every `/media/<id>` request: its static-paths worker failed to start (Windows exit code 0xC0000142), a problem with that process, not the code.
4. **Draft, publish and preview.** The split-screen preview, Publish, Revert, and device widths. **Done 2026-12-02.** Unit tests cover `publishDraft` (it passes `requirePublisher()`, a refusal leaves the published version alone, and it records the publisher), `revertDraft` (it passes `requireEditor()` and returns the reverted draft), the unpublished-changes flag `saveDraft` returns, `sameContent` and the device fitting. In a browser under `next start`, at 1440px, 1024px, 800px and 390px: an edit autosaves and the preview updates in place, keeping its scroll position; Publish creates a version recorded as "Demo editor" and the public page changes; Publish is disabled while saving and while a field is invalid; Revert right after an edit whose autosave was still waiting reverts the stored draft, the form and the preview, and nothing is saved afterwards; Revert from an invalid field; the three device widths; links inside the preview; a preview in its own tab following saves; the header's height at each width. `data/redtail.db` was demo-reset to the seed afterwards (published version 7). The `next dev` server running at the time still returned 500 for every `/media/<id>` request (see step 3), so the browser checks ran under `next start` again.
5. **Schedules and media.** Schedule fields, the preview date and item states; upload with resizing, alt text and focal point; image-or-video hero background. **Done 2026-12-02.** Unit tests cover `itemState` (and that it agrees with `isVisible`), the Pacific-time conversion through both 2026 daylight-saving changes, upload processing (resizing, orientation, metadata stripped, formats refused), the upload route (it passes `requireEditor()`, refuses another origin and unknown formats, stores and serves the result), the media route, storage (ranges, no overwrite, cancelling a stream), the store's media methods, `deleteMedia` (the seam, in use, seed) and the preview-date URL helpers. In a browser under `next start` at 1440px, 1024px and 390px: the demo script's step 3 (sale slide enabled with an end of Dec 25, 12:00 AM, strip off, preview date Dec 26 hides the sale and its badge says Ended, Back to now), the preview keeping its scroll position and page state across date changes, a date typed with the keyboard, a preview in its own tab keeping its `?at=` date while following saves, the end-before-start error, an image uploaded from a tile (resized to WebP, alt text cleared and focused, focal point dragged, crop previews and the preview updating), the hero switched to an image and back, a video uploaded and then deleted from the library (file removed, `/media/<id>` 404), the preview date panel at 390px, and no console errors. `data/redtail.db` was demo-reset afterwards and the test upload deleted.
6. **Demo polish.** Demo reset, and a full run through the demo script. **Done 2026-12-02.** Unit tests cover the store's demo reset (the seed back as the draft and as a new published version, every upload forgotten and returned, seed media kept) and the `demoReset` server function (it passes `requirePublisher()`, a refusal changes nothing, it records the publisher, and deletes upload rows and files). In a browser under `next start` at 1440px, the whole demo script: the public page as Option 1; the gift card slide dragged to first place, preview as the Giftcard artboard, published; the sale slide enabled with Ends = Dec 25, 12:00 AM and the strip off, preview and then the public page as the Holiday sale artboard, the preview date at Dec 24, 11:30 PM showing the sale and at Dec 26 hiding it with its badge at Ended, Back to now, published; a 3000×2000 JPEG uploaded from the Lessons tile's Replace image (stored as a 2560×1707 WebP, alt text cleared and focused, "Not saved: 1 field needs fixing" until it was written, focal point dragged onto the subject, the preview's tile cropped around it) and a test video uploaded as the hero background; Revert; demo reset, whose dialog counted the two uploads, after which the database held the seed as version 12 and as the draft, both files and rows were gone, `/media/<id>` answered 404 for them, the library no longer listed them and the preview showed Option 1 again. The More menu and both dialogs were also checked at 1024px and 390px, with focus returning to the More button. `data/redtail.db` ends as the seed (draft equal to published version 12) and `data/media/` is empty. The `next dev` server running at the time still returned 500 for every `/media/<id>` request (see step 3), so the checks ran under `next start` again.

## Assumptions and open questions

Every build step is done; none of these blocks the demo.

1. **Where the demo runs.** Assumed: locally, or on one machine with a disk. Not confirmed.
2. **"Customizable admin UI".** Assumed to mean that developers tailor the admin per client in code, not that editors configure it. Kevin was asked and has not answered.
3. **Production database.** Postgres or Azure SQL (ADR-0006).
4. **Timezone for schedules.** Assumed `America/Los_Angeles` (ADR-0004).
5. **Per-item schedules versus a campaign switch.** Per-item is assumed.
6. **Real content.** Sale dates, the junior camps price, and real link targets are placeholders in the design.
7. **Glossary.** The terms in `CONTEXT.md` were chosen by Claude from the design's own labels; "banner" and "card" were deliberately retired as ambiguous. Kevin has not reviewed them.
8. **Seasonal strip on phones.** The seed uses the desktop message, which wraps to three lines at 390px. The Mobile artboard shows a shorter message ("Save in the pro shop"). Options: accept the wrap, cap the message length, or add an optional short message for phones. Left as is in step 6.
9. **Sale slide on phones.** No artboard shows it. Ported as the desktop layout stacked, it is about 1,000px tall, and because the carousel is as tall as its tallest slide, the other slides grow to match on phones while the sale is visible. Options: a compact phone layout for the sale slide (for example, offers as figures only), or letting the carousel's height follow the current slide on phones. Left as is in step 6.
10. **Still unchecked.** Drizzle's SQL Server support, only if Azure SQL becomes the production database.
11. **Seed alt text that did not match its photo.** Fixed in step 6 by rewriting four alt texts to describe the design's photos (see the step 6 decisions). If Redtail has the photos the design's alt text describes (an instructor coaching a group on the putting green, a TrackMan range bay, the inside of the pro shop), they would replace the stock photos.
12. **Creating slides and tiles from nothing.** Step 3 only duplicates them (see above), and step 5 did not add it although an image can now be chosen: "new standard slide" and "new tile" would open the media library first. A sale slide or gift card slide can still only be copied from an existing one, so deleting the only sale slide means a demo reset to get one back.
13. **Publishing without confirmation.** Publish acts on one click (step 4) and there is no unpublish; undoing a publish means editing the draft back and publishing again. A confirmation step, or a "publish history" with restore, may be wanted before real use.
14. **Preview widths.** Phone, Tablet and Desktop are 390px, 768px and 1440px; Tablet shows the phone layout because the site switches at 1024px. A Laptop width (1280px) is a one-line addition in `src/components/admin/devices.ts`.
15. **Upload limits and format.** 25 MB per image and 50 MB per video, images re-encoded as WebP within 2560px, videos stored untouched (no transcoding, no poster made from the video): all Claude's guesses for the demo. Production with Azure Blob Storage might rather keep originals and resize on delivery.
16. **Media used only by older published versions** can be deleted, which would break those versions if a "publish history with restore" (question 13) is added later.
17. **Hero image background.** It is shown sharp, while the hero video is blurred. Whether an image background should be blurred too, or dimmed differently, is a design question.
18. **Uploads and demo reset.** Decided in step 6: demo reset deletes every upload. Revisit if editors ever upload media they want to keep across a demo reset.
19. **Demo reset outside the demo.** It publishes the seed content and deletes every upload in one click after a confirmation. It belongs to the demo; the real build should remove it, or keep it only in non-production environments.
