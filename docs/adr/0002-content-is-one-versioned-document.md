---
status: accepted
---

# The page's content is one versioned document

All editable content of the landing page is stored as a single JSON document validated by one Zod schema, not as a table per content type. There is exactly one mutable draft; publishing copies it into a new immutable published version, and the public site renders the newest published version. For one page with fixed sections this makes draft/publish, preview, history, revert and demo reset almost free, and it turns the editing operations into plain data edits: on/off is an `enabled` flag, order is array order, and a schedule is `startsAt`/`endsAt` on the item.

## Considered options

- **A table per content type** (strips, slides, tiles), each row carrying its own draft and published state. Rejected: per-item draft state makes "what will the page look like after I publish?" hard to answer, and every feature (preview, history, revert) has to be built once per table.

## Consequences

- Publishing is all-or-nothing for the page. There is no per-item publish.
- Two editors saving at the same time overwrite each other (last write wins). Acceptable for the demo; it must be addressed before production.
- Not suited to collections of hundreds of items. The production path is one document per page plus a site-settings document, using the same pattern.
- Stored documents outlive schema changes. Every schema change must keep older documents readable, through defaults or an explicit migration keyed on a `schemaVersion` field in the document.
- Media files are not stored in the document; it references them by id.
