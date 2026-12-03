import { useId, useRef } from "react";
import type { PublishedSummary } from "@/app/admin/actions";
import { dangerButton, smallButton } from "./styles";
import { formatAdminTime } from "./time";

// Publish and Revert, in the admin's dark header, with whether the draft
// holds changes visitors do not see yet.

export type Notice = { kind: "done" | "error"; text: string };

export function describePublished(published: PublishedSummary): string {
  return `version ${published.id}, published ${formatAdminTime(published.publishedAt)} by ${published.publishedBy}`;
}

export function PublishControls({
  className = "",
  published,
  pendingChanges,
  publishBlockedBy,
  busy,
  notice,
  onPublish,
  onRevert,
}: {
  className?: string;
  published: PublishedSummary;
  /** Whether the editor's draft, saved or not, differs from the newest published version. */
  pendingChanges: boolean;
  /** Why Publish is unavailable, or null when it is available. */
  publishBlockedBy: string | null;
  busy: "publishing" | "reverting" | null;
  notice: Notice | null;
  onPublish: () => void;
  onRevert: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const visitorsSee = `Visitors see ${describePublished(published)}.`;

  return (
    <div className={`flex min-w-0 items-center gap-2 ${className}`}>
      {notice ? (
        <span
          role={notice.kind === "error" ? "alert" : "status"}
          title={notice.text}
          className={`min-w-0 truncate text-sm ${notice.kind === "error" ? "font-medium text-amber-200" : "text-white/80"}`}
        >
          {notice.text}
        </span>
      ) : (
        <span title={visitorsSee} className="hidden min-w-0 items-center gap-2 text-sm text-white/70 sm:flex">
          <span
            aria-hidden="true"
            className={`size-2 shrink-0 rounded-full ${pendingChanges ? "bg-amber-300" : "bg-emerald-400"}`}
          />
          <span className="truncate">{pendingChanges ? "Unpublished changes" : "No unpublished changes"}</span>
        </span>
      )}
      <button
        type="button"
        className="inline-flex h-8 shrink-0 items-center rounded-md border border-white/25 px-3 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
        disabled={!pendingChanges || busy !== null}
        title={pendingChanges ? "Discard the draft's changes" : "The draft has no changes to discard"}
        onClick={() => dialog.current?.showModal()}
      >
        {busy === "reverting" ? "Reverting…" : "Revert"}
      </button>
      <button
        type="button"
        className="inline-flex h-8 shrink-0 items-center rounded-md bg-accent px-3.5 text-sm font-semibold text-white transition-colors hover:bg-link-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/45"
        disabled={publishBlockedBy !== null || busy !== null}
        title={publishBlockedBy ?? "Make the draft the published page"}
        onClick={onPublish}
      >
        {busy === "publishing" ? "Publishing…" : "Publish"}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="m-auto w-[min(440px,calc(100%-32px))] rounded-lg bg-white p-0 text-body shadow-[0_24px_60px_rgba(0,0,0,0.3)] backdrop:bg-[rgba(12,13,15,0.5)]"
      >
        <div className="space-y-3 p-5">
          <h2 id={titleId} className="text-base font-semibold text-ink">
            Revert the draft?
          </h2>
          <p className="text-sm text-muted">
            Every change made since the last publish is discarded, including any not saved yet. The draft goes back to{" "}
            <span className="font-medium text-ink">{describePublished(published)}</span>, which visitors see now.
          </p>
        </div>
        <form method="dialog" className="flex justify-end gap-2 border-t border-line-soft bg-page px-5 py-3">
          <button className={smallButton} autoFocus>
            Cancel
          </button>
          <button
            type="button"
            className={dangerButton}
            onClick={() => {
              dialog.current?.close();
              onRevert();
            }}
          >
            Revert draft
          </button>
        </form>
      </dialog>
    </div>
  );
}
