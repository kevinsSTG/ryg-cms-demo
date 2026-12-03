import { useEffect, useId, useRef, useState } from "react";
import { CalendarIcon, ChevronDownIcon } from "./icons";
import { DateTimeInput } from "./schedule-fields";
import * as styles from "./styles";
import { BUSINESS_TIME_ZONE_NAME, formatAdminTime, formatFullAdminTime } from "./time";

/**
 * The preview date: a button in the preview's toolbar showing "Now" or the
 * chosen moment, which opens a small panel to change it.
 */
export function PreviewDateControl({
  value,
  onChange,
}: {
  /** The preview date as ISO 8601, or null for now. */
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const inputId = useId();

  // Closes on Escape, returning focus to the button, and on a click elsewhere.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const chosen = value !== null;
  return (
    <div ref={root} className="relative shrink-0">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        title={value !== null ? `Preview date: ${formatFullAdminTime(value)}` : "Preview date: now"}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-slate ${
          chosen ? "bg-amber-100 text-amber-900 hover:bg-amber-200" : "bg-page text-slate hover:text-ink"
        }`}
      >
        <CalendarIcon />
        <span className="sr-only">Preview date: </span>
        {value !== null ? formatAdminTime(value) : "Now"}
        <ChevronDownIcon />
      </button>
      {open && (
        <div
          id={panelId}
          role="group"
          aria-label="Preview date"
          className="absolute top-full left-0 z-20 mt-2 w-[min(300px,calc(100vw-32px))] space-y-3 rounded-lg border border-line-soft bg-white p-4 shadow-[0_12px_32px_rgba(10,20,12,0.18)]"
        >
          <div>
            <label htmlFor={inputId} className={styles.label}>
              Preview date
            </label>
            <p className="mt-0.5 text-xs text-muted">
              See the draft as visitors will see it at this moment, with each item’s schedule applied. Item states in
              the editor follow it too. {BUSINESS_TIME_ZONE_NAME}.
            </p>
          </div>
          <DateTimeInput id={inputId} value={value} onChange={onChange} autoFocus className={`${styles.input} tabular-nums`} />
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={styles.smallButton} disabled={!chosen} onClick={() => onChange(null)}>
              Back to now
            </button>
            <button
              type="button"
              className={styles.smallButton}
              onClick={() => {
                setOpen(false);
                button.current?.focus();
              }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
