# Redtail landing CMS demo

The Redtail Golf Center landing page and a hand-built admin where an editor changes its promotional content, previews it and publishes it. One Next.js app: the public page is `/`, the admin is `/admin`. The words used for the page's parts and for editing are defined in [`CONTEXT.md`](CONTEXT.md); scope, decisions and open questions are in [`docs/plan.md`](docs/plan.md), and the larger decisions in [`docs/adr/`](docs/adr/).

## Running it

```sh
pnpm install
pnpm dev          # or: pnpm build && pnpm start
```

Open `/` and `/admin` on the port it prints (3000 by default). The first request creates `data/redtail.db` holding the seed content (the Option 1 design) and serves seed media from `seed/media/`; uploads go to `data/media/`. Both are git-ignored. `pnpm test` and `pnpm lint` check the code.

There is no sign-in yet (ADR-0005): keep the app off public URLs.

## The demo

Start from the seed: if the page is not the Option 1 design, use **⋯ → Demo reset…** in the admin's header.

1. **Option 1.** Open `/`.
2. **Gift card first.** In `/admin`, Promo carousel: drag the gift card slide by its handle to just below the holiday sale slide, which is switched off. The preview opens on the gift card slide. **Publish**.
3. **Holiday sale.** Switch the holiday sale slide on, open it, and under Schedule set **Ends** to Dec 25, 12:00 AM: the end is exclusive, so the sale shows through December 24 (Pacific time). Switch the seasonal strip off. The preview opens on the sale slide and has no strip. Use the calendar button in the preview's toolbar to set the preview date to Dec 26: the sale is gone and its badge says Ended. **Back to now**, then **Publish**. (Run after December 24, 2026, pick a later end date.)
4. **A new tile image.** Tile row: open a tile, **Replace image**, **Upload image**. The alt text is cleared and focused, and the draft does not save until it is written. Drag the focal point onto the subject; the crop previews and the preview follow.
5. **Back to the start.** **Revert** discards step 4. **⋯ → Demo reset…** publishes the seed content again and deletes the uploads.
