"use server";

import { requireEditor } from "@/auth/require-editor";
import { contentDocumentSchema } from "@/content/schema";
import { contentStore } from "@/content/store";

// Server functions for the admin. Each one is reachable by a direct POST, so
// each calls requireEditor() itself before touching the store (ADR-0005).

export type SaveDraftResult = { ok: true; savedAt: string } | { ok: false; error: string };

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
  const draft = await contentStore().saveDraft(parsed.data);
  return { ok: true, savedAt: draft.updatedAt.toISOString() };
}
