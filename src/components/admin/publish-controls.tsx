import { useId, useRef, type ReactNode, type Ref } from "react";
import type { PublishedSummary } from "@/app/admin/actions";
import { ExternalIcon, MoreIcon } from "./icons";
import { dangerButton, smallButton } from "./styles";
import { formatAdminTime } from "./time";

// Publish, Revert and, in the More menu, demo reset, in the admin's dark
// header, with whether the draft holds changes visitors do not see yet.

export type Notice = { kind: "done" | "error"; text: string };

export type Busy = "publishing" | "reverting" | "resetting";

export function describePublished(published: PublishedSummary): string {
  return `version ${published.id}, published ${formatAdminTime(published.publishedAt)} by ${published.publishedBy}`;
}

const headerButton =
  "inline-flex h-8 shrink-0 items-center rounded-md border border-white/25 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

const menuItem =
  "flex w-full items-start gap-2 rounded px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-page focus-visible:bg-page focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent";

export function PublishControls({
  className = "",
  published,
  pendingChanges,
  publishBlockedBy,
  uploadCount,
  busy,
  notice,
  onPublish,
  onRevert,
  onDemoReset,
}: {
  className?: string;
  published: PublishedSummary;
  /** Whether the editor's draft, saved or not, differs from the newest published version. */
  pendingChanges: boolean;
  /** Why Publish is unavailable, or null when it is available. */
  publishBlockedBy: string | null;
  /** How many uploads the media library holds: a demo reset deletes them. */
  uploadCount: number;
  busy: Busy | null;
  notice: Notice | null;
  onPublish: () => void;
  onRevert: () => void;
  onDemoReset: () => void;
}) {
  const revertDialog = useRef<HTMLDialogElement>(null);
  const resetDialog = useRef<HTMLDialogElement>(null);
  const visitorsSee = `Visitors see ${describePublished(published)}.`;

  return (
    <div className={`flex min-w-0 items-center gap-2 ${className}`}>
      {busy === "resetting" ? (
        <span role="status" className="min-w-0 truncate text-sm text-white/80">
          Resetting the demo…
        </span>
      ) : notice ? (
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
        className={`${headerButton} px-3`}
        disabled={!pendingChanges || busy !== null}
        title={pendingChanges ? "Discard the draft's changes" : "The draft has no changes to discard"}
        onClick={() => revertDialog.current?.showModal()}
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
      <MoreMenu busy={busy !== null} onDemoReset={() => resetDialog.current?.showModal()} />

      <ConfirmDialog
        ref={revertDialog}
        title="Revert the draft?"
        confirmLabel="Revert draft"
        onConfirm={onRevert}
      >
        <p>
          Every change made since the last publish is discarded, including any not saved yet. The draft goes back to{" "}
          <span className="font-medium text-ink">{describePublished(published)}</span>, which visitors see now.
        </p>
      </ConfirmDialog>

      <ConfirmDialog ref={resetDialog} title="Reset the demo?" confirmLabel="Reset demo" onConfirm={onDemoReset}>
        <p>
          The draft and the published page go back to the seed content, the Option 1 design. It is published straight
          away as a new version, so visitors see it at once. Every change to the draft is lost, including any not saved
          yet.
        </p>
        <p>
          {uploadCount === 0
            ? "The media library holds no uploads, so no media is deleted."
            : `The media library’s ${uploadCount === 1 ? "upload is" : `${uploadCount} uploads are`} deleted; the seed content’s media stays.`}
        </p>
      </ConfirmDialog>
    </div>
  );
}

/**
 * Actions used less often than Publish and Revert: demo reset, and below
 * 640px, where the header has no room for it, the link to the published page.
 */
function MoreMenu({ busy, onDemoReset }: { busy: boolean; onDemoReset: () => void }) {
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={button}
        type="button"
        popoverTarget={menuId}
        aria-label="More actions"
        title="More actions"
        className={`${headerButton} w-8 justify-center`}
      >
        <MoreIcon />
      </button>
      {/* A popover sits in the top layer and closes on Escape or a click elsewhere. It is placed under its button as it opens. */}
      <div
        ref={menu}
        id={menuId}
        popover="auto"
        onBeforeToggle={(event) => {
          if (event.newState !== "open" || !button.current) return;
          const rect = button.current.getBoundingClientRect();
          event.currentTarget.style.top = `${rect.bottom + 6}px`;
          event.currentTarget.style.right = `${Math.max(8, window.innerWidth - rect.right)}px`;
        }}
        className="inset-auto m-0 w-64 rounded-lg border border-line-soft bg-white p-1 text-body shadow-[0_12px_32px_rgba(0,0,0,0.22)]"
      >
        <a href="/" target="_blank" rel="noreferrer" className={`${menuItem} sm:hidden`}>
          <span className="flex-1 font-medium">Published page</span>
          <span className="mt-0.5 text-muted">
            <ExternalIcon />
          </span>
        </a>
        <button
          type="button"
          className={menuItem}
          disabled={busy}
          onClick={() => {
            // Hiding the menu first returns focus to its button, where the dialog will return it.
            menu.current?.hidePopover();
            onDemoReset();
          }}
        >
          <span>
            <span className="block font-medium">Demo reset…</span>
            <span className="mt-0.5 block text-xs text-muted">
              The draft and the published page go back to the seed content; uploads are deleted.
            </span>
          </span>
        </button>
      </div>
    </>
  );
}

/** A modal question with Cancel, focused first, and a destructive confirm button. */
function ConfirmDialog({
  ref,
  title,
  confirmLabel,
  onConfirm,
  children,
}: {
  ref: Ref<HTMLDialogElement>;
  title: string;
  confirmLabel: string;
  onConfirm: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      className="m-auto w-[min(440px,calc(100%-32px))] rounded-lg bg-white p-0 text-body shadow-[0_24px_60px_rgba(0,0,0,0.3)] backdrop:bg-[rgba(12,13,15,0.5)]"
    >
      <div className="space-y-3 p-5">
        <h2 id={titleId} className="text-base font-semibold text-ink">
          {title}
        </h2>
        <div className="space-y-2 text-sm text-muted">{children}</div>
      </div>
      <form method="dialog" className="flex justify-end gap-2 border-t border-line-soft bg-page px-5 py-3">
        <button className={smallButton} autoFocus>
          Cancel
        </button>
        <button
          type="button"
          className={dangerButton}
          onClick={(event) => {
            event.currentTarget.closest("dialog")?.close();
            onConfirm();
          }}
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
