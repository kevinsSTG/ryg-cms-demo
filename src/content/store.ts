import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { desc, eq, notInArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { usedMediaIds } from "./media-use";
import { contentDocumentSchema, parseContentDocument, type ContentDocument } from "./schema";
import { seedContent, seedMedia } from "./seed";
import * as tables from "./tables";

// The content store: draft, published versions, publish, revert, demo reset,
// and the media table. It is the only code that touches the database
// (ADR-0006); swapping SQLite for Postgres or Azure SQL means rewriting this
// file and tables.ts, not its callers, which is why its interface is async
// even though better-sqlite3 is not.
//
// It does not check who is calling. Every server function that writes, or
// reads the draft, calls requireEditor() before it calls the store (ADR-0005).

/** Whoever caused a change, recorded with each published version. */
export type Actor = { id: string; name: string };

export type Draft = { document: ContentDocument; updatedAt: Date };

export type PublishedVersion = {
  id: number;
  document: ContentDocument;
  publishedAt: Date;
  publishedBy: Actor;
};

/** What the database knows about a media file. The bytes are in media storage. */
export type Media = {
  id: string;
  name: string;
  contentType: string;
  width: number;
  height: number;
  byteSize: number;
  createdAt: Date;
};

/**
 * What a demo reset did: the seed content is the draft and the newest
 * published version, and the uploads it forgot, whose files the caller
 * removes.
 */
export type DemoReset = { draft: Draft; published: PublishedVersion; removedMedia: Media[] };

/**
 * Why media could not be deleted: it does not exist, it is part of the seed
 * content (a demo reset needs it), or the draft or the newest published
 * version uses it.
 */
export type MediaDeletion =
  | { ok: true; media: Media }
  | { ok: false; reason: "notFound" | "seed" | "inDraft" | "published" };

export type ContentStore = {
  /** The single working copy. Visitors never see it. */
  getDraft(): Promise<Draft>;
  /** Replaces the draft. Rejects a document the schema refuses, leaving the draft unchanged. */
  saveDraft(document: ContentDocument): Promise<Draft>;
  /** The newest published version: what visitors see. */
  getPublished(): Promise<PublishedVersion>;
  /** Makes the current draft the newest published version. */
  publish(by: Actor): Promise<PublishedVersion>;
  /** Discards the draft's changes by replacing it with the newest published version. */
  revert(): Promise<Draft>;
  /**
   * Returns the draft and the published page to the seed content, as a new
   * published version, and forgets every upload: once the draft and the
   * published page are the seed, nothing uses them. The caller removes their
   * files. Missing seed media rows are added back.
   */
  demoReset(by: Actor): Promise<DemoReset>;
  listMedia(): Promise<Media[]>;
  getMedia(id: string): Promise<Media | null>;
  /** Records a media file already written to media storage. */
  addMedia(media: Omit<Media, "createdAt">): Promise<Media>;
  /**
   * Forgets a media file, unless it is seed media or in use by the draft or
   * the newest published version. The caller removes the file itself.
   */
  deleteMedia(id: string): Promise<MediaDeletion>;
  close(): void;
};

/** Recorded as the publisher of the first published version. */
export const SEED_ACTOR: Actor = { id: "seed", name: "Seed content" };

const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

type StoreOptions = { now?: () => Date };

/**
 * Opens (creating if needed) the database at `filename`, applies pending
 * migrations, and seeds an empty database with the seed content as both the
 * draft and the first published version. Pass ":memory:" for a throwaway store.
 */
export function openContentStore(filename: string, options: StoreOptions = {}): ContentStore {
  return createContentStore(openDatabase(filename), options);
}

function openDatabase(filename: string): Database.Database {
  if (filename !== ":memory:") mkdirSync(path.dirname(filename), { recursive: true });
  const sqlite = new Database(filename);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("busy_timeout = 5000");
  return sqlite;
}

function createContentStore(sqlite: Database.Database, options: StoreOptions): ContentStore {
  const now = options.now ?? (() => new Date());
  const db = drizzle(sqlite);
  migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });

  type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

  function readDraft(tx: Tx | typeof db): Draft {
    const row = tx.select().from(tables.draft).where(eq(tables.draft.id, 1)).get();
    if (!row) throw new Error("The content store has no draft");
    return { document: parseContentDocument(row.document), updatedAt: new Date(row.updatedAt) };
  }

  function writeDraft(tx: Tx | typeof db, document: ContentDocument): Draft {
    const updatedAt = now();
    tx.insert(tables.draft)
      .values({ id: 1, document, updatedAt: updatedAt.toISOString() })
      .onConflictDoUpdate({ target: tables.draft.id, set: { document, updatedAt: updatedAt.toISOString() } })
      .run();
    return { document, updatedAt };
  }

  function readPublished(tx: Tx | typeof db): PublishedVersion {
    const row = tx.select().from(tables.publishedVersions).orderBy(desc(tables.publishedVersions.id)).limit(1).get();
    if (!row) throw new Error("The content store has no published version");
    return toPublishedVersion(row);
  }

  function insertPublished(tx: Tx, document: ContentDocument, by: Actor): PublishedVersion {
    const row = tx
      .insert(tables.publishedVersions)
      .values({
        document,
        publishedAt: now().toISOString(),
        publishedById: by.id,
        publishedByName: by.name,
      })
      .returning()
      .get();
    return toPublishedVersion(row);
  }

  function insertSeedMedia(tx: Tx) {
    const createdAt = now().toISOString();
    tx.insert(tables.media)
      .values(seedMedia.map((m) => ({ ...m, createdAt })))
      .onConflictDoNothing()
      .run();
  }

  db.transaction((tx) => {
    const seed = contentDocumentSchema.parse(seedContent);
    if (!tx.select({ id: tables.draft.id }).from(tables.draft).get()) writeDraft(tx, seed);
    if (!tx.select({ id: tables.publishedVersions.id }).from(tables.publishedVersions).limit(1).get()) {
      insertPublished(tx, seed, SEED_ACTOR);
    }
    insertSeedMedia(tx);
  });

  return {
    async getDraft() {
      return readDraft(db);
    },

    async saveDraft(document) {
      return writeDraft(db, contentDocumentSchema.parse(document));
    },

    async getPublished() {
      return readPublished(db);
    },

    async publish(by) {
      return db.transaction((tx) => insertPublished(tx, readDraft(tx).document, by));
    },

    async revert() {
      return db.transaction((tx) => writeDraft(tx, readPublished(tx).document));
    },

    async demoReset(by) {
      return db.transaction((tx) => {
        const seed = contentDocumentSchema.parse(seedContent);
        const draft = writeDraft(tx, seed);
        insertSeedMedia(tx);
        const published = insertPublished(tx, seed, by);
        // The seed uses only seed media, so no upload is in use any more.
        // Older published versions may still name them; nothing restores those.
        const removed = tx
          .delete(tables.media)
          .where(notInArray(tables.media.id, [...SEED_MEDIA_IDS]))
          .returning()
          .all();
        return { draft, published, removedMedia: removed.map(toMedia) };
      });
    },

    async listMedia() {
      return db
        .select()
        .from(tables.media)
        .orderBy(tables.media.createdAt, tables.media.name)
        .all()
        .map(toMedia);
    },

    async getMedia(id) {
      const row = db.select().from(tables.media).where(eq(tables.media.id, id)).get();
      return row ? toMedia(row) : null;
    },

    async addMedia(media) {
      const row = db
        .insert(tables.media)
        .values({ ...media, createdAt: now().toISOString() })
        .returning()
        .get();
      return toMedia(row);
    },

    async deleteMedia(id) {
      return db.transaction((tx): MediaDeletion => {
        const row = tx.select().from(tables.media).where(eq(tables.media.id, id)).get();
        if (!row) return { ok: false, reason: "notFound" };
        if (SEED_MEDIA_IDS.has(id)) return { ok: false, reason: "seed" };
        if (usedMediaIds(readDraft(tx).document).has(id)) return { ok: false, reason: "inDraft" };
        if (usedMediaIds(readPublished(tx).document).has(id)) return { ok: false, reason: "published" };
        tx.delete(tables.media).where(eq(tables.media.id, id)).run();
        return { ok: true, media: toMedia(row) };
      });
    },

    close() {
      sqlite.close();
    },
  };
}

const SEED_MEDIA_IDS = new Set(seedMedia.map((m) => m.id));

/** Whether `id` names one of the seed media files, which are never deleted. */
export const isSeedMedia = (id: string) => SEED_MEDIA_IDS.has(id);

function toMedia(row: typeof tables.media.$inferSelect): Media {
  return { ...row, createdAt: new Date(row.createdAt) };
}

function toPublishedVersion(row: typeof tables.publishedVersions.$inferSelect): PublishedVersion {
  return {
    id: row.id,
    document: parseContentDocument(row.document),
    publishedAt: new Date(row.publishedAt),
    publishedBy: { id: row.publishedById, name: row.publishedByName },
  };
}

const DEFAULT_DATABASE = path.join(process.cwd(), "data", "redtail.db");

// One database connection per server process, kept on globalThis so that hot
// reloads in development reuse it instead of leaking a new one. The store
// around it is rebuilt when this module reloads, so edits to it take effect.
const shared = globalThis as typeof globalThis & { __redtailContentDatabase?: Database.Database };
let appStore: ContentStore | undefined;

/**
 * The app's content store, opened on first use. The database file is
 * `data/redtail.db` unless `CONTENT_DATABASE_PATH` names another.
 */
export function contentStore(): ContentStore {
  if (!appStore) {
    shared.__redtailContentDatabase ??= openDatabase(process.env.CONTENT_DATABASE_PATH || DEFAULT_DATABASE);
    appStore = createContentStore(shared.__redtailContentDatabase, {});
  }
  return appStore;
}
