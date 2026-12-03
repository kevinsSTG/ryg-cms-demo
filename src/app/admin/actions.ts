"use server";

import { requireEditor, requirePublisher } from "@/auth/require-editor";
import { sameContent } from "@/content/same-content";
import { contentDocumentSchema, type ContentDocument } from "@/content/schema";
import { contentStore, type PublishedVersion } from "@/content/store";

// Server functions for the admin. Each one is reachable by a direct POST, so
// each passes the authorization seam itself before touching the store
// (ADR-0005): requireEditor() for the draft, requirePublisher() for publishing.
//
// None of them asks Next.js to re-render the admin page: the editor keeps the
// draft in client state and updates it from what these return.

/** What the admin shows about the newest published version. */
export type PublishedSummary = { id: number; publishedAt: string; publishedBy: string };

export type SaveDraftResult =
  | {
      ok: true;
      savedAt: string;
      /** Whether the saved draft differs from the newest published version. */
      unpublishedChanges: boolean;
    }
  | { ok: false; error: string };

export type PublishDraftResult = { ok: true; published: PublishedSummary } | { ok: false; error: string };

export type RevertDraftResult =
  | { ok: true; document: ContentDocument; savedAt: string; published: PublishedSummary }
  | { ok: false; error: string };

/**
 * Autosave: replaces the draft with `document`. Saving never changes what
 * visitors see. The admin validates with the same schema before calling this,
 * so a refusal here means a stale or hand-made request; the previous draft is
 * kept either way.
 */
export async function saveDraft(document: unknown): Promise<SaveDraftResult> {
  await requireEditor();
  const parsed = contentDocumentSchema.safeParse(document);
  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    return { ok: false, error: `The draft was not saved: ${issue.path.join(".")}: ${issue.message}` };
  }
  const store = contentStore();
  const draft = await store.saveDraft(parsed.data);
  const published = await store.getPublished();
  return {
    ok: true,
    savedAt: draft.updatedAt.toISOString(),
    unpublishedChanges: !sameContent(draft.document, published.document),
  };
}

/**
 * Publish: makes the draft as stored the newest published version, recording
 * who published it. The admin only offers this when every change is saved,
 * so the stored draft is what the editor sees.
 */
export async function publishDraft(): Promise<PublishDraftResult> {
  const publisher = await requirePublisher();
  const version = await contentStore().publish(publisher);
  return { ok: true, published: summarize(version) };
}

/**
 * Revert: discards the draft's changes by replacing it with the newest
 * published version, and returns the reverted draft so the editor can show it.
 */
export async function revertDraft(): Promise<RevertDraftResult> {
  await requireEditor();
  const store = contentStore();
  const draft = await store.revert();
  const published = await store.getPublished();
  return {
    ok: true,
    document: draft.document,
    savedAt: draft.updatedAt.toISOString(),
    published: summarize(published),
  };
}

function summarize(version: PublishedVersion): PublishedSummary {
  return { id: version.id, publishedAt: version.publishedAt.toISOString(), publishedBy: version.publishedBy.name };
}
