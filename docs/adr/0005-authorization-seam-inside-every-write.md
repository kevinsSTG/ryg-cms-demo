---
status: accepted
---

# No auth in the demo, but every write and draft read passes through an authorization seam

Kevin decided not to invest in authentication for the demo, but to plan for it. Every server function that changes content or media, and every read of the draft, calls `requireEditor()` first. In the demo it returns a fixed demo editor; real authentication later replaces the body of that one function (expected: Microsoft Entra ID, since production is planned for Azure). The check sits inside each write, not only on the `/admin` routes, because Next.js server functions are reachable directly over HTTP: protecting the pages alone would leave the writes open.

## Consequences

- `requireEditor()` returning a constant is deliberate, not dead code. Do not remove the calls or collapse them into a single route-level check.
- Publishing goes through its own check, so an editor/publisher split can be added later without touching call sites.
- Every published version records who published it and when, from day one, using the editor the seam returns.
- In code (build step 3): the seam is `src/auth/require-editor.ts` (`requireEditor()` and the publish check `requirePublisher()`). Server functions live in `src/app/admin/actions.ts` and call it first; server components read the draft through `src/app/admin/data.ts`, which calls it too.
- Build step 4: `publishDraft` calls `requirePublisher()`, not `requireEditor()`, and records the editor it returns as the publisher; `revertDraft` calls `requireEditor()`; the preview page reads the draft through `readDraft()`.
- Build step 5: uploads are a route handler (`POST /admin/media`), because server functions accept at most 1 MB per request. It calls `requireEditor()` first, like a server function, and also refuses requests whose `Origin` is another site (`src/auth/same-origin.ts`): Next.js checks this for server functions but not for route handlers, and the check matters once sign-in uses cookies. `deleteMedia` is a server function and calls `requireEditor()`.
- Build step 6: `demoReset` is a server function that calls `requirePublisher()`, like `publishDraft`, because it publishes the seed content, and records the editor it returns as the publisher.
- Until real auth exists, the demo must not be reachable on a public URL: anyone could edit content and upload files. If it has to be shared, add a shared password read from an environment variable first.
