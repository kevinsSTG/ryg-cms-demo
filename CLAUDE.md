@AGENTS.md

# Redtail landing CMS demo

Read before changing behaviour: `CONTEXT.md` (vocabulary: use these terms in code), `docs/adr/` (decisions), `docs/plan.md` (scope, design source, build order and its status), and `docs/handoff.md` while it exists.

- Commands: `pnpm dev`, `pnpm test` (Vitest), `pnpm lint`, `pnpm build`.
- Site components receive resolved content and contain no visibility logic; `resolveContent` decides what is visible (ADR-0004).
- Keep `await connection()` and `export const instant = false` on the landing page; never cache or prerender it (ADR-0004).
- Every write and draft read calls `requireEditor()` once it exists (ADR-0005).
