import { AlertIcon, CheckIcon } from "./icons";
import type { SaveStatus } from "./use-autosave";

// Times in the admin are shown in the business's timezone (ADR-0004), which
// also makes the server and browser render the same text.
const BUSINESS_TIME_ZONE = "America/Los_Angeles";

const savedTime = new Intl.DateTimeFormat("en-US", {
  timeZone: BUSINESS_TIME_ZONE,
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** Whether the draft holds the form's latest changes, and what to do if not. */
export function SaveStatusIndicator({
  status,
  issueCount,
  onShowIssue,
  onRetry,
}: {
  status: SaveStatus;
  issueCount: number;
  onShowIssue: () => void;
  onRetry: () => void;
}) {
  const action = "rounded px-1.5 py-0.5 font-semibold underline underline-offset-2 hover:bg-white/10";
  return (
    <div role="status" className="flex min-w-0 items-center gap-2 text-sm">
      {status.kind === "saved" && (
        <>
          <span className="text-emerald-400">
            <CheckIcon />
          </span>
          <span className="truncate text-white/80">Draft saved {savedTime.format(status.savedAt)}</span>
        </>
      )}
      {status.kind === "saving" && (
        <>
          <span className="size-3 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />
          <span className="text-white/80">Saving…</span>
        </>
      )}
      {status.kind === "invalid" && (
        <>
          <span className="text-amber-300">
            <AlertIcon />
          </span>
          <span className="truncate text-white">
            Not saved: {issueCount === 1 ? "1 field needs" : `${issueCount} fields need`} fixing
          </span>
          <button type="button" className={`${action} text-amber-200`} onClick={onShowIssue}>
            Show
          </button>
        </>
      )}
      {status.kind === "failed" && (
        <>
          <span className="text-amber-300">
            <AlertIcon />
          </span>
          <span className="truncate text-white" title={status.message}>
            Not saved: {status.message}
          </span>
          <button type="button" className={`${action} text-amber-200`} onClick={onRetry}>
            Try again
          </button>
        </>
      )}
    </div>
  );
}
