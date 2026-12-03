---
status: accepted
---

# Tailwind for styling, without shadcn/ui

Both the site and the admin are styled with Tailwind, with one theme holding the design's colours and fonts. The design source is written as inline styles on every element, so it is translated once whichever system we choose. Desktop and mobile are separate artboards, so we author the responsive layer ourselves, and breakpoint variants keep both layouts in one component. Kevin also prefers Tailwind.

shadcn/ui is left out. Kevin wanted it only if it would vastly speed development or improve consistency, and here it does neither: the admin needs about ten building blocks, native HTML covers the awkward ones (`<dialog>`, `datetime-local`), shadcn has no sortable list (dnd-kit is needed regardless), and consistency comes from the shared theme.

## Consequences

- A few one-off effects from the design (the hero's gradient overlay, the glass buttons, hand-set image crops) are small pieces of plain CSS, not utilities.
- Revisit shadcn if the admin grows data tables, comboboxes or date-range pickers, or if one component becomes painful to hand-build (the date-time picker is the likeliest). It copies components into the repo, so adopting it later is incremental.
