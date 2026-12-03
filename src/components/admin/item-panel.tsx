import { useId, useRef, type ReactNode } from "react";
import { AlertIcon, ChevronIcon, CopyIcon, GripIcon, TrashIcon } from "./icons";
import type { DragHandleRef } from "./sortable-list";
import { dangerButton, iconButton, smallButton } from "./styles";

// One item in a sortable list (a hero button, promo slide or tile): a row with
// its drag handle, name, enabled switch and actions, which expands to its form.

export function ItemPanel({
  handleRef,
  name,
  badge,
  state,
  enabled,
  enabledSwitch,
  expanded,
  onExpandedChange,
  issueCount,
  actions,
  children,
}: {
  handleRef: DragHandleRef;
  /** What the editor calls this item: its title or label. */
  name: string;
  /** The kind of item, where a list mixes kinds: "Sale slide". */
  badge?: string;
  /** Whether a scheduled item is visible at the preview date. */
  state?: ReactNode;
  enabled: boolean;
  enabledSwitch: ReactNode;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  issueCount: number;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const bodyId = useId();
  return (
    // A size container: a narrow row hides the word "Enabled" beside its switch (see EnabledSwitch).
    <div
      className={`@container rounded-md border bg-white transition-colors ${issueCount > 0 ? "border-red-300" : "border-line-soft"}`}
    >
      {/* On narrow screens the switch and actions wrap under the name. */}
      <div className="flex flex-wrap items-center gap-1 py-1.5 pr-2 pl-1">
        <button
          ref={handleRef}
          type="button"
          className={`${iconButton} cursor-grab touch-none active:cursor-grabbing`}
          aria-label={`Reorder ${name}`}
          title="Drag to reorder"
        >
          <GripIcon />
        </button>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={bodyId}
          onClick={() => onExpandedChange(!expanded)}
          className="flex min-w-36 flex-1 basis-0 items-center gap-2 rounded-md px-1.5 py-1.5 text-left transition-colors hover:bg-page focus-visible:outline-2 focus-visible:outline-slate"
        >
          <span className="shrink-0 text-muted">
            <ChevronIcon open={expanded} />
          </span>
          {/* The name gets the whole first line; what is known about the item goes under it. */}
          <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <span className={`max-w-full truncate text-sm font-semibold ${enabled ? "text-ink" : "text-muted"}`}>{name}</span>
            {(badge || state || issueCount > 0) && (
              <span className="flex flex-wrap items-center gap-1.5">
                {badge && (
                  <span className="shrink-0 rounded-full bg-page px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-slate">
                    {badge}
                  </span>
                )}
                {state}
                {issueCount > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-red-700">
                    <AlertIcon />
                    {issueCount} to fix
                  </span>
                )}
              </span>
            )}
          </span>
        </button>
        <div className="ml-auto flex items-center gap-0.5 pl-1">
          {enabledSwitch}
          {actions && <span className="mx-1.5 h-5 w-px bg-line-soft" aria-hidden="true" />}
          {actions}
        </div>
      </div>
      <div id={bodyId} hidden={!expanded} className="space-y-5 border-t border-line-soft px-4 py-5 sm:px-5">
        {expanded && children}
      </div>
    </div>
  );
}

export function DuplicateButton({ name, disabled, onDuplicate }: { name: string; disabled?: boolean; onDuplicate: () => void }) {
  return (
    <button
      type="button"
      className={iconButton}
      aria-label={`Duplicate ${name}`}
      title={disabled ? "The list is full" : "Duplicate"}
      disabled={disabled}
      onClick={onDuplicate}
    >
      <CopyIcon />
    </button>
  );
}

/** Deletes an item from the draft after the editor confirms in a modal dialog. */
export function DeleteButton({ name, kind, onDelete }: { name: string; kind: string; onDelete: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button
        type="button"
        className={iconButton}
        aria-label={`Delete ${name}`}
        title="Delete"
        onClick={() => dialog.current?.showModal()}
      >
        <TrashIcon />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="m-auto w-[min(420px,calc(100%-32px))] rounded-lg bg-white p-0 text-body shadow-[0_24px_60px_rgba(0,0,0,0.3)] backdrop:bg-[rgba(12,13,15,0.5)]"
      >
        <div className="space-y-3 p-5">
          <h2 id={titleId} className="text-base font-semibold text-ink">
            Delete this {kind}?
          </h2>
          <p className="text-sm text-muted">
            <span className="font-medium text-ink">{name}</span> will be removed from the draft. Visitors keep seeing
            it until the draft is published.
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
              onDelete();
            }}
          >
            Delete {kind}
          </button>
        </form>
      </dialog>
    </>
  );
}
