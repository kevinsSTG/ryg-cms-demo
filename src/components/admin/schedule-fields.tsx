import { useState, type ComponentProps } from "react";
import { itemState, type ItemState } from "@/content/resolve";
import type { Schedule, Scheduled } from "@/content/schema";
import { usePreviewMoment, useIssue } from "./context";
import { bindFields, fieldId, type FieldProps } from "./document-edits";
import { FieldGroup } from "./fields";
import { CloseIcon } from "./icons";
import { sameMoment } from "./preview-messages";
import * as styles from "./styles";
import { BUSINESS_TIME_ZONE_NAME, formatAdminTime, formatFullAdminTime, fromBusinessWallTime, toBusinessWallTime } from "./time";

// Schedules and the states they produce. Editors enter times in the
// business's timezone; the content document stores UTC instants.

/**
 * A `datetime-local` input for a UTC instant (ISO 8601) shown in the
 * business's timezone, or null when empty. It keeps what the editor is typing
 * and reports a value only once it is a complete wall time, so half-typed
 * dates (a year passes through 0002, 0020 and 0202) are never reported, and
 * a value that changes from outside (Revert, Back to now) replaces the text.
 */
export function DateTimeInput({
  value,
  onChange,
  ...props
}: { value: string | null; onChange: (value: string | null) => void } & Omit<
  ComponentProps<"input">,
  "value" | "onChange" | "type"
>) {
  const [text, setText] = useState(() => (value === null ? "" : toBusinessWallTime(value)));
  const [shown, setShown] = useState(value);
  if (!sameMoment(value, shown)) {
    setShown(value);
    if (!sameMoment(value, text === "" ? null : fromBusinessWallTime(text))) {
      setText(value === null ? "" : toBusinessWallTime(value));
    }
  }
  return (
    <input
      {...props}
      type="datetime-local"
      min="2000-01-01T00:00"
      max="2999-12-31T23:59"
      value={text}
      onChange={(event) => {
        const next = event.target.value;
        setText(next);
        if (next === "") {
          onChange(null);
          return;
        }
        const instant = fromBusinessWallTime(next);
        if (instant !== null) onChange(instant);
      }}
    />
  );
}

/** A schedule's start and end. Outside its schedule an item is not shown, even when enabled. */
export function ScheduleFields({ value, onChange, path }: FieldProps<Schedule>) {
  const field = bindFields(value, onChange, path);
  return (
    <FieldGroup legend="Schedule">
      <p className="-mt-1 text-xs text-muted">
        Optional. Times are {BUSINESS_TIME_ZONE_NAME}. To show an item through a whole day, end it at 12:00 AM the
        next day.
      </p>
      <div className="space-y-5">
        <InstantField
          label="Starts"
          describe={(at) => (at ? `Shown from ${formatFullAdminTime(at)}.` : "Empty: shown as soon as it is enabled.")}
          {...field("startsAt")}
        />
        <InstantField
          label="Ends"
          describe={(at) => (at ? `Hidden from ${formatFullAdminTime(at)}.` : "Empty: shown until it is switched off.")}
          {...field("endsAt")}
        />
      </div>
    </FieldGroup>
  );
}

function InstantField({
  label,
  describe,
  value,
  onChange,
  path,
}: FieldProps<string | null> & { label: string; describe: (value: string | null) => string }) {
  const id = fieldId(path);
  const error = useIssue(path);
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={`${styles.label} mb-1.5 block`}>
        {label} <span className="font-normal text-muted">(optional)</span>
      </label>
      <div className="flex items-center gap-1">
        <DateTimeInput
          id={id}
          value={value}
          onChange={onChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
          className={`${styles.input} w-full max-w-60 min-w-0 tabular-nums`}
        />
        <button
          type="button"
          className={styles.iconButton}
          aria-label={`Clear ${label.toLowerCase()}`}
          title={`Clear ${label.toLowerCase()}`}
          disabled={value === null}
          onClick={() => onChange(null)}
        >
          <CloseIcon />
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className={`${styles.errorText} mt-1.5`}>
          {error}
        </p>
      )}
      <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
        {describe(value)}
      </p>
    </div>
  );
}

const STATE_LABELS: Record<ItemState, string> = {
  visible: "Visible",
  off: "Off",
  startsLater: "Starts later",
  ended: "Ended",
};

const STATE_STYLES: Record<ItemState, string> = {
  visible: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  off: "bg-page text-muted ring-line",
  startsLater: "bg-sky-50 text-sky-800 ring-sky-600/20",
  ended: "bg-amber-50 text-amber-800 ring-amber-600/25",
};

/**
 * Whether a scheduled item is visible at the preview date, or why not. Comes
 * from the same rule the page uses (itemState in resolve.ts).
 */
export function ItemStateBadge({ item }: { item: Scheduled }) {
  const moment = usePreviewMoment();
  const state = itemState(item, moment.at);
  const when = moment.chosen ? `at the preview date, ${formatAdminTime(moment.at)}` : "now";
  const { startsAt, endsAt } = item.schedule;
  const detail =
    state === "visible"
      ? `Visible ${when}`
      : state === "off"
        ? "Switched off: not shown whatever its schedule"
        : state === "startsLater"
          ? `Not shown ${when}: starts ${formatAdminTime(startsAt!)}`
          : `Not shown ${when}: ended ${formatAdminTime(endsAt!)}`;
  return (
    <span
      title={detail}
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ring-1 ring-inset ${STATE_STYLES[state]}`}
    >
      <span aria-hidden="true">{STATE_LABELS[state]}</span>
      <span className="sr-only">{detail}</span>
    </span>
  );
}
