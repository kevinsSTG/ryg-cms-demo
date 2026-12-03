# Handoff: development in progress

First written 2026-12-02 by the planning session; updated 2026-12-02 after build step 1. Delete this file once the content store exists (build step 2); everything durable is in the documents it points to.

## State

Build step 1 is done: the app is scaffolded (Next.js 16.5, Tailwind 4, pnpm), and the landing page is ported from Option 1 to section components in `src/components/site/`, responsive from the Mobile artboard. The page renders hard-coded seed content (`src/content/seed.ts`) through `resolveContent` (`src/content/resolve.ts`, with tests). The design files and media are in the repo (`design/`, `seed/media/`). Step 1 is committed on the local branch `step-1-static-port`, branched from `master`; there is no remote.

Decisions made during the port, and two new open questions about phones, are in `docs/plan.md` ("Decisions made while porting" and "Assumptions and open questions").

## Read first

1. [`CONTEXT.md`](../CONTEXT.md): the vocabulary. Use these terms in code and conversation. Kevin tends to say "banner" and "card"; the glossary replaces both with more specific terms.
2. [`docs/adr/`](./adr/): seven decisions and the reasons for them.
3. [`docs/plan.md`](./plan.md): scope, the design source and how to read it, the content model sketch, decisions made while porting, and the build order.

## Do next

Build step 2 in `docs/plan.md`:

1. Write the Zod schema in `src/content/schema.ts` with guardrails taken from what the design can hold. Export types with the same names as `src/content/types.ts`, then delete that file.
2. Write the SQLite store (`src/content/store.ts`): draft, published versions, publish, revert, demo reset. It is the only code that touches the database.
3. Make the landing page render the newest published version. Keep `await connection()` and `instant = false` in front of the read (ADR-0004).
4. Done when the three artboard states (Option 1, Giftcard, Holiday sale) can be reproduced by changing stored data alone.

## Who decided what

Kevin stated these himself:

- One Next.js app with a hand-built admin (the option labelled "A" during planning).
- Build Option 1 of the design.
- Demo first; some code may be reused for the real build.
- Do not invest in auth now, but plan for it.
- He prefers Tailwind, mildly. No shadcn unless it would vastly speed development or improve consistency.
- Production is planned for Azure; he said this does not matter for the demo.

Claude proposed the rest and Kevin did not object: the single content document with draft and published versions, SQLite and Drizzle, Zod, the iframe preview with autosave, the scope table, per-item schedules, the image-or-video hero background, focal points, and the glossary terms. Treat them as decided, but a one-line confirmation is cheap if one of them starts to cost real effort. The port's own decisions (in `docs/plan.md`) were not discussed with Kevin either.

## Verify before relying on it

Settled during step 1:

- How Next.js 16 opts a route out of prerendering: `await connection()` plus `export const instant = false`. Recorded in ADR-0004.
- TypeScript: `create-next-app` chose 5.9.3.

Still unchecked:

- Whether pnpm 10 needs dependency build scripts approved before `better-sqlite3` will install. `pnpm-workspace.yaml` already lists `sharp` and `unrs-resolver` under `ignoredBuiltDependencies`.
- Which dnd-kit package is the current recommendation for a sortable list.
- Drizzle's SQL Server support, only if Azure SQL becomes the production database.

## Environment

- Windows 10; PowerShell is the primary shell and Git Bash is available.
- Node 22.19.0 and pnpm 10.34.9.
- `pnpm dev`, `pnpm test`, `pnpm lint`, `pnpm build`.
- The original design artifact cannot be read by Claude. Kevin's copy, linked in the plan, can; its files are already copied into `design/`.

## Suggested skills

- `tdd` for the content store: publish, revert and demo reset, and keeping older documents readable as the schema changes.
- `codebase-design` for the three seams (content store, media storage, auth), which are meant to be deep modules with small interfaces.
- `domain-modeling` to keep `CONTEXT.md` and the ADRs current as terms and decisions change.
- `run` to launch the app and compare the page against the design.
