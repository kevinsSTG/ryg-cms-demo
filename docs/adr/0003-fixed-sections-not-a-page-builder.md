---
status: accepted
---

# Editors change content inside fixed sections; there is no page builder

Editors can edit, enable, schedule and reorder items inside the sections the design defines. They cannot add, remove or rearrange sections, or change layout and styling. The value of a custom CMS over a generic one is its guardrails (an editor cannot break the layout), and a page builder would multiply the scope of both the schema and the admin.

## Consequences

- Adding a section, or a new promo slide layout, is a code change: schema, site component and admin form.
- Guardrails are part of the schema: required fields, character limits, and minimum and maximum item counts. They are derived from what the design can hold, for example a standard slide's title is a single line that truncates.
- The admin's forms read these limits from the schema (`src/components/admin/limits.ts`) instead of repeating them, so changing a limit in `schema.ts` changes the form's character count and add buttons with it.
- In the demo the top bar and menu, the visit strip and the footer are not editable at all. See the scope table in `docs/plan.md`.
