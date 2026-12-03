---
status: accepted
---

# Visibility is resolved per request from the content document and the current time

Schedules make the page's output depend on the clock, so a cached or prerendered page would keep showing an item after its schedule ends. One pure function, `resolveContent(document, now)`, decides what is visible. The public page calls it on every request with the newest published version and the real time; the preview calls it with the draft and the chosen preview date. The demo therefore renders the landing page on every request, with no page cache.

## Consequences

- The landing page route must be explicitly opted out of Next.js prerendering and caching. Left to its defaults, a page that only reads a local database can be built once and served forever, and schedules silently stop working. Do not "optimise" this away.
- Production may add caching only together with invalidation on publish and at every upcoming schedule boundary (the next `startsAt` or `endsAt`).
- Components contain no visibility logic. They receive content that has already been resolved.
- "Preview as of a date" costs nothing extra: it is the same function with a different `now`.
- Times are stored in UTC. The admin shows and accepts them in the business's timezone, assumed to be `America/Los_Angeles` (Redtail is in Beaverton, Oregon). This assumption has not been confirmed.
