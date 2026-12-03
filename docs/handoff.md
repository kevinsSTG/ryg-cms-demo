# Handoff: start of development

Written 2026-12-02 by the planning session, for the session that starts the build. Delete this file once development is under way; everything durable is in the documents it points to.

## State

Planning is finished. There is no application code. The repo contains only documentation, and at the time of writing none of it was committed (branch `master`, one empty initial commit).

## Read first

1. [`CONTEXT.md`](../CONTEXT.md): the vocabulary. Use these terms in code and conversation. Kevin tends to say "banner" and "card"; the glossary replaces both with more specific terms.
2. [`docs/adr/`](./adr/): seven decisions and the reasons for them.
3. [`docs/plan.md`](./plan.md): scope, the design source and how to read it, the content model sketch, and the build order.

## Do next

Steps 1 and 2 of the build order in `docs/plan.md`:

1. Fetch the five Option 1 design files and the media from the artifact (the plan says how). Keep the copies in the repo; the session that read them kept them only in a temporary folder.
2. Scaffold Next.js with Tailwind using pnpm.
3. Port Option 1 to static section components, responsive from the Mobile artboard.
4. Write the content schema, the SQLite store, the seed content and `resolveContent` with tests.

## Who decided what

Kevin stated these himself:

- One Next.js app with a hand-built admin (the option labelled "A" during planning).
- Build Option 1 of the design.
- Demo first; some code may be reused for the real build.
- Do not invest in auth now, but plan for it.
- He prefers Tailwind, mildly. No shadcn unless it would vastly speed development or improve consistency.
- Production is planned for Azure; he said this does not matter for the demo.

Claude proposed the rest and Kevin did not object: the single content document with draft and published versions, SQLite and Drizzle, Zod, the iframe preview with autosave, the scope table, per-item schedules, the image-or-video hero background, focal points, and the glossary terms. Treat them as decided, but a one-line confirmation is cheap if one of them starts to cost real effort. The unanswered questions are listed at the end of `docs/plan.md`.

## Verify before relying on it

The planning session did not check these against current documentation:

- How Next.js 16 opts a route out of prerendering and caching (ADR-0004 depends on it).
- Whether pnpm 10 needs dependency build scripts approved before `better-sqlite3` will install.
- Which dnd-kit package is the current recommendation for a sortable list.
- Whether Next.js 16.5 supports TypeScript 7 (7.0.2 is the latest published). Let `create-next-app` choose the TypeScript version.
- Drizzle's SQL Server support, only if Azure SQL becomes the production database.

## Environment

- Windows 10; PowerShell is the primary shell and Git Bash is available.
- Node 22.19.0 and pnpm 10.34.9 are installed.
- The original design artifact cannot be read by Claude. Use Kevin's copy, linked in the plan.

## Suggested skills

- `tdd` for `resolveContent` and the content store: schedule boundaries, enabled and schedule combinations, zero or one visible slide.
- `codebase-design` for the three seams (content store, media storage, auth), which are meant to be deep modules with small interfaces.
- `domain-modeling` to keep `CONTEXT.md` and the ADRs current as terms and decisions change.
- `prototype` if the admin layout needs exploring before committing to one.
- `run` to launch the app and compare the page against the design.
