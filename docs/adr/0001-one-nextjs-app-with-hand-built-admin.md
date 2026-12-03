---
status: accepted
---

# One Next.js app with a hand-built admin

The demo is a marketing landing page whose promotional content (seasonal strip, hero, promo slides, tiles) is edited, previewed and published by non-developers. We build the public site and the admin as one Next.js application, with the admin under `/admin` and an admin UI we write ourselves, instead of adopting a CMS product or splitting into a site service and a CMS service. One codebase lets the preview render the real site components from the draft, lets one schema drive storage, form validation and the site's types, and leaves the editing experience entirely ours to tailor, which is what the demo is meant to show.

## Considered options

- **Payload CMS inside the Next.js app.** Drafts, versions, scheduled publishing, image handling, live preview and roles come built in. Rejected for the demo because the admin would be Payload's UI plus our extensions, not a tailored editor. Revisit if requirements grow to roles, a version-history UI, many page types or localization: at that point we would be rebuilding Payload.
- **Static site (Astro) plus a separate CMS/API service.** Cleanest boundary and fastest site, but two deploys, and both preview and scheduling get harder across the boundary.
- **Git-based CMS (Keystatic, TinaCMS).** No database and free history, but publishing means a rebuild, scheduling is awkward and images live in git.
- **Hosted CMS (Sanity, Storyblok).** Quickest to working, but not custom, priced per seat, and content is held by a vendor.

## Consequences

- We own everything a CMS product would have provided: auth, uploads, drafts, history.
- The site and the admin may only meet at the content layer (see ADR-0002), so they can become two deployables later. Split when a second site consumes the content, when the admin must sit on a different security boundary from the public site, or when different teams own each half.
- The demo may seed the real build, so seams matter more than polish: see ADR-0005 (auth) and ADR-0006 (database and media storage).
