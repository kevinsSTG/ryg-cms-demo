import { sql } from "drizzle-orm";
import { check, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// SQLite tables behind the content store (ADR-0006). Only store.ts and
// drizzle.config.ts import this file. After changing it, run `pnpm db:generate`
// and commit the new migration in drizzle/.
//
// Content documents are stored as JSON text and validated on the way in and
// out by the Zod schema (ADR-0002); the database does not know their shape.
// Times are ISO 8601 UTC strings.

/** The single working copy of the content document. Always exactly one row, id 1. */
export const draft = sqliteTable(
  "draft",
  {
    id: integer("id").primaryKey(),
    document: text("document", { mode: "json" }).$type<unknown>().notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [check("draft_single_row", sql`${t.id} = 1`)],
);

/** Immutable snapshots of the content document. The highest id is the newest. */
export const publishedVersions = sqliteTable("published_versions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  document: text("document", { mode: "json" }).$type<unknown>().notNull(),
  publishedAt: text("published_at").notNull(),
  publishedById: text("published_by_id").notNull(),
  publishedByName: text("published_by_name").notNull(),
});

/** Uploaded image and video files. The bytes live in media storage, not here. */
export const media = sqliteTable("media", {
  id: text("id").primaryKey(),
  /** A name editors recognise, such as the original file name. */
  name: text("name").notNull(),
  contentType: text("content_type").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  byteSize: integer("byte_size").notNull(),
  createdAt: text("created_at").notNull(),
});
