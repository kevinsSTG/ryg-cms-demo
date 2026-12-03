---
status: accepted
---

# Visibility is resolved per request from the content document and the current time

Schedules make the page's output depend on the clock, so a cached or prerendered page would keep showing an item after its schedule ends. One pure function, `resolveContent(document, now)`, decides what is visible. The public page calls it on every request with the newest published version and the real time; the preview calls it with the draft and the chosen preview date. The demo therefore renders the landing page on every request, with no page cache.

## Consequences

- The landing page route must be explicitly opted out of Next.js prerendering and caching. Left to its defaults, a page that only reads a local database can be built once and served forever, and schedules silently stop working. Do not "optimise" this away.
  - **How, in Next.js 16.5** (checked against the docs bundled in `node_modules/next/dist/docs` on 2026-12-02): the app runs with Cache Components on, the `create-next-app` default, and `export const dynamic` no longer exists. The page calls `await connection()` from `next/server` before reading content, which stops prerendering there; the bundled docs name `better-sqlite3` as a driver that needs this, because synchronous queries would otherwise complete at build time. The page also exports `instant = false`, because the whole page is content and has no useful static shell; without it, Next.js asks for a `<Suspense>` boundary around the read. `next build` lists the route as `ƒ (Dynamic)`.
- The preview (`/admin/preview`, build step 4) is rendered the same way: on every request, with `instant = false`, reading the draft after `connection()`. The preview date (build step 5) is the `?at=` search parameter, an ISO 8601 instant, and is passed to `resolveContent` as `now`; without it the preview uses the real time. The editor changes it with a soft navigation inside the preview's iframe, so the preview is still rendered on the server for each date.
- Production may add caching only together with invalidation on publish and at every upcoming schedule boundary (the next `startsAt` or `endsAt`).
- Components contain no visibility logic. They receive content that has already been resolved.
- "Preview as of a date" costs nothing extra: it is the same function with a different `now`.
- Times are stored in UTC. The admin shows and accepts them in the business's timezone, assumed to be `America/Los_Angeles` (Redtail is in Beaverton, Oregon). This assumption has not been confirmed.
