// How the editor and the preview talk. The editor announces every draft it
// saves on a BroadcastChannel, so the preview in its iframe, and any preview
// opened in another tab, re-renders from the new draft. A preview inside the
// editor's iframe reports back which draft it rendered, so the editor can show
// that the preview is catching up and resend if a save landed while the
// iframe was still loading.

export const DRAFT_CHANNEL = "redtail-draft";

/** Editor to previews: the draft saved at `savedAt` is the newest. */
export type DraftSavedMessage = { type: "draft-saved"; savedAt: string };

/** Preview to the editor that frames it: the preview now shows the draft saved at `draftSavedAt`. */
export type PreviewRenderedMessage = { type: "preview-rendered"; draftSavedAt: string };

export function isDraftSavedMessage(data: unknown): data is DraftSavedMessage {
  return isMessage(data, "draft-saved") && typeof data.savedAt === "string";
}

export function isPreviewRenderedMessage(data: unknown): data is PreviewRenderedMessage {
  return isMessage(data, "preview-rendered") && typeof data.draftSavedAt === "string";
}

/** Whether the draft saved at `a` is newer than the one saved at `b`. Both are ISO 8601. */
export function savedLater(a: string, b: string): boolean {
  return Date.parse(a) > Date.parse(b);
}

function isMessage(data: unknown, type: string): data is Record<string, unknown> {
  return typeof data === "object" && data !== null && (data as { type?: unknown }).type === type;
}
