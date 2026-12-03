"use server";

import { requireEditor, requirePublisher } from "@/auth/require-editor";
import { sameContent } from "@/content/same-content";
import { contentDocumentSchema, type ContentDocument } from "@/content/schema";
import { contentStore, type MediaDeletion, type PublishedVersion } from "@/content/store";
import { removeMediaFile } from "@/media/storage";

// Server functions for the admin. Each one is reachable by a direct POST, so
// each passes the authorization seam itself before touching the store
// (ADR-0005): requireEditor() for the draft and media, requirePublisher() for
// publishing and demo reset. Uploads are not here but in the route handler
// media/route.ts, because server functions accept at most 1 MB per request.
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

export type DemoResetResult =
  | {
      ok: true;
      document: ContentDocument;
      savedAt: string;
      published: PublishedSummary;
      /** The uploads the reset deleted, for the media library to forget. */
      removedMediaIds: string[];
    }
  | { ok: false; error: string };

/**
 * Demo reset: the draft and the published page go back to the seed content,
 * published as a new version, and every upload is deleted, since nothing uses
 * it any more. It changes what visitors see, so it passes the publish check.
 * Returns the new draft so the editor can show it.
 */
export async function demoReset(): Promise<DemoResetResult> {
  const publisher = await requirePublisher();
  const reset = await contentStore().demoReset(publisher);
  // The media table no longer lists them, so /media/<id> already answers 404;
  // a file that cannot be removed now is only left over on disk.
  await Promise.all(
    reset.removedMedia.map((media) =>
      removeMediaFile(media.id, media.contentType).catch((error: unknown) =>
        console.error(`Demo reset: could not remove the file for media ${media.id}`, error),
      ),
    ),
  );
  return {
    ok: true,
    document: reset.draft.document,
    savedAt: reset.draft.updatedAt.toISOString(),
    published: summarize(reset.published),
    removedMediaIds: reset.removedMedia.map((media) => media.id),
  };
}

export type DeleteMediaResponse = { ok: true } | { ok: false; error: string };

const CANNOT_DELETE: Record<Extract<MediaDeletion, { ok: false }>["reason"], string> = {
  notFound: "It was already deleted.",
  seed: "It is part of the seed content, which a demo reset needs.",
  inDraft: "The draft uses it.",
  published: "The published page uses it: visitors still see it.",
};

/**
 * Deletes uploaded media that nothing uses: not the draft, not the newest
 * published version. Seed media is never deleted.
 */
export async function deleteMedia(id: unknown): Promise<DeleteMediaResponse> {
  await requireEditor();
  if (typeof id !== "string") return { ok: false, error: "Not a media id." };
  const result = await contentStore().deleteMedia(id);
  if (!result.ok) return { ok: false, error: CANNOT_DELETE[result.reason] };
  await removeMediaFile(result.media.id, result.media.contentType);
  return { ok: true };
}

function summarize(version: PublishedVersion): PublishedSummary {
  return { id: version.id, publishedAt: version.publishedAt.toISOString(), publishedBy: version.publishedBy.name };
}
