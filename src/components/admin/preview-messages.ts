// How the editor and the preview talk. The editor announces every draft it
// saves on a BroadcastChannel, so the preview in its iframe, and any preview
// opened in another tab, re-renders from the new draft. A preview inside the
// editor's iframe reports back which draft it rendered, so the editor can show
// that the preview is catching up and resend if a save landed while the
// iframe was still loading.
//
// The preview date travels in the preview's URL (`?at=`), so a preview opened
// in its own tab shows the moment its URL names, or now. The editor tells
// only the preview in its own iframe when the preview date changes, by
// postMessage, and that preview moves to the new URL without reloading.

export const DRAFT_CHANNEL = "redtail-draft";

/** Editor to previews: the draft saved at `savedAt` is the newest. */
export type DraftSavedMessage = { type: "draft-saved"; savedAt: string };

/** Editor to the preview in its iframe: show the page at this moment (ISO 8601), or now when null. */
export type PreviewDateMessage = { type: "preview-date"; at: string | null };

/**
 * Preview to the editor that frames it: the preview now shows the draft saved
 * at `draftSavedAt`, at the preview date `previewDate` (null: now).
 */
export type PreviewRenderedMessage = { type: "preview-rendered"; draftSavedAt: string; previewDate: string | null };

export function isDraftSavedMessage(data: unknown): data is DraftSavedMessage {
  return isMessage(data, "draft-saved") && typeof data.savedAt === "string";
}

export function isPreviewRenderedMessage(data: unknown): data is PreviewRenderedMessage {
  return (
    isMessage(data, "preview-rendered") &&
    typeof data.draftSavedAt === "string" &&
    (data.previewDate === null || typeof data.previewDate === "string")
  );
}

export function isPreviewDateMessage(data: unknown): data is PreviewDateMessage {
  return isMessage(data, "preview-date") && (data.at === null || (typeof data.at === "string" && isInstant(data.at)));
}

const PREVIEW_PATH = "/admin/preview";

/** The preview's URL for a preview date (ISO 8601), or for now when null. */
export function previewUrl(at: string | null): string {
  return at === null ? PREVIEW_PATH : `${PREVIEW_PATH}?at=${encodeURIComponent(at)}`;
}

/** The preview date named by the preview's `at` search param, or null (now) if it names none. */
export function parsePreviewDate(at: string | string[] | undefined): Date | null {
  return typeof at === "string" && isInstant(at) ? new Date(at) : null;
}

/** Whether two preview dates (ISO 8601, or null for now) are the same moment. */
export function sameMoment(a: string | null, b: string | null): boolean {
  return a === null || b === null ? a === b : Date.parse(a) === Date.parse(b);
}

/** A full ISO 8601 date and time with a timezone, not a bare date or anything else Date.parse guesses at. */
function isInstant(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
}

/** Whether the draft saved at `a` is newer than the one saved at `b`. Both are ISO 8601. */
export function savedLater(a: string, b: string): boolean {
  return Date.parse(a) > Date.parse(b);
}

function isMessage(data: unknown, type: string): data is Record<string, unknown> {
  return typeof data === "object" && data !== null && (data as { type?: unknown }).type === type;
}
