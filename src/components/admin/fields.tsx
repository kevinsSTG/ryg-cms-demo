import Image from "next/image";
import type { ReactNode } from "react";
import type { z } from "zod";
import { imageUseSchema, linkSchema, type ImageUse, type Link } from "@/content/schema";
import { mediaUrl } from "@/media/url";
import { useIssue, useMedia } from "./context";
import { bindFields, fieldId, removeAt, type FieldProps } from "./document-edits";
import { CloseIcon, PlusIcon } from "./icons";
import { countLimits, textLimits } from "./limits";
import * as styles from "./styles";

// Form fields for the content document. Each takes its guardrails from the
// schema it is given and its error from the draft's validation issues, looked
// up by its path, so the form shows exactly what saving would refuse.

/** Character counts are shown for text an editor writes, not for URLs. */
const COUNTED_UP_TO = 300;

type TextFieldProps = FieldProps<string> & {
  label: string;
  /** The schema of this value: its character limit and whether it is required. */
  schema: z.ZodString;
  hint?: ReactNode;
  /** Overrides the schema, for text whose requirement depends on another field. */
  required?: boolean;
  /** Defaults to a text area for text longer than one short line. */
  multiline?: boolean;
  /** Hides the label visually (it stays for screen readers), for rows in a list. */
  compact?: boolean;
  disabled?: boolean;
  inputMode?: "text" | "url";
  placeholder?: string;
};

export function TextField({
  label,
  schema,
  hint,
  required,
  multiline,
  compact = false,
  disabled,
  inputMode,
  placeholder,
  value,
  onChange,
  path,
}: TextFieldProps) {
  const id = fieldId(path);
  const error = useIssue(path);
  const limits = textLimits(schema);
  const isRequired = required ?? limits.required;
  const length = value.trim().length;
  const showCount = limits.max <= COUNTED_UP_TO;
  const isMultiline = multiline ?? limits.max > 60;
  const describedBy =
    [hint && `${id}-hint`, showCount && `${id}-count`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  const count = showCount && (
    <span
      id={`${id}-count`}
      className={`shrink-0 text-xs tabular-nums ${length > limits.max ? "font-semibold text-red-700" : "text-muted"}`}
    >
      {length}/{limits.max}
      <span className="sr-only"> characters</span>
    </span>
  );
  // A compact one-line field shows its count inside the input, at the right.
  const countInside = compact && !isMultiline && showCount;
  const countBelow = compact && !countInside && count;

  const control = {
    id,
    value,
    disabled,
    placeholder,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    "aria-required": isRequired || undefined,
    className: `${styles.input} ${countInside ? "pr-16" : ""}`,
  };

  return (
    <div className="min-w-0">
      <div className={compact ? "sr-only" : "mb-1.5 flex items-baseline justify-between gap-3"}>
        <label htmlFor={id} className={styles.label}>
          {label}
          {!isRequired && <span className="font-normal text-muted"> (optional)</span>}
        </label>
        {!compact && count}
      </div>
      <div className="relative">
        {isMultiline ? (
          <textarea
            {...control}
            // Grows with its text where the browser supports field-sizing.
            rows={Math.min(5, Math.max(2, Math.ceil(limits.max / 70)))}
            className={`${control.className} resize-y field-sizing-content ${compact ? "" : "min-h-15"}`}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <input
            {...control}
            type="text"
            inputMode={inputMode}
            spellCheck={inputMode === "url" ? false : undefined}
            autoComplete="off"
            onChange={(e) => onChange(e.target.value)}
          />
        )}
        {countInside && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">{count}</span>
        )}
      </div>
      {(error || hint || countBelow) && (
        <div className="mt-1.5 flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            {error && (
              <p id={`${id}-error`} className={styles.errorText}>
                {error}
              </p>
            )}
            {hint && (
              <p id={`${id}-hint`} className="text-xs text-muted">
                {hint}
              </p>
            )}
          </div>
          {countBelow}
        </div>
      )}
    </div>
  );
}

export function UrlField(props: FieldProps<string> & { label: string; hint?: ReactNode }) {
  return (
    <TextField
      {...props}
      schema={linkSchema.shape.href}
      multiline={false}
      inputMode="url"
      placeholder="https://…, /page or #section"
    />
  );
}

export function Checkbox({ label, hint, value, onChange, path }: FieldProps<boolean> & { label: string; hint?: string }) {
  const id = fieldId(path);
  return (
    <div className="flex items-start gap-2.5">
      <input
        id={id}
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-0.5 size-4 shrink-0 accent-slate"
      />
      <div>
        <label htmlFor={id} className="text-sm text-ink">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-xs text-muted">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

/** An item's on/off switch. Off items stay in the draft but are not shown on the page. */
export function EnabledSwitch({ value, onChange, path, itemName }: FieldProps<boolean> & { itemName: string }) {
  return (
    <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium text-slate">
      Enabled
      <button
        id={fieldId(path)}
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={`Enabled: ${itemName}`}
        onClick={() => onChange(!value)}
        className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-line transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate aria-checked:bg-emerald-600"
      >
        <span
          className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${value ? "translate-x-[18px]" : "translate-x-0.5"}`}
        />
      </button>
    </label>
  );
}

/** A group of related fields with a caption. */
export function FieldGroup({ legend, children, id }: { legend: string; children: ReactNode; id?: string }) {
  return (
    <fieldset id={id} tabIndex={id ? -1 : undefined} className={styles.group}>
      <legend className={styles.groupLegend}>{legend}</legend>
      {children}
    </fieldset>
  );
}

/** A link's label, target and new-tab flag. Without a legend the fields are not grouped. */
export function LinkFields({ legend, value, onChange, path }: FieldProps<Link> & { legend?: string }) {
  const field = bindFields(value, onChange, path);
  const fields = (
    <>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <TextField label="Label" schema={linkSchema.shape.label} {...field("label")} />
        <UrlField label="Link to" {...field("href")} />
      </div>
      <Checkbox label="Open in a new tab" {...field("newTab")} />
    </>
  );
  return legend ? <FieldGroup legend={legend}>{fields}</FieldGroup> : <div className="space-y-4">{fields}</div>;
}

/** A list of short texts, such as bullets, with add and remove buttons held to the schema's counts. */
export function StringListField({
  label,
  itemLabel,
  schema,
  value,
  onChange,
  path,
}: FieldProps<string[]> & {
  label: string;
  /** What one entry is called, for buttons and screen readers: "Bullet". */
  itemLabel: string;
  schema: z.ZodArray<z.ZodString>;
}) {
  const id = fieldId(path);
  const error = useIssue(path);
  const { min, max } = countLimits(schema);
  const noun = itemLabel.toLowerCase();

  return (
    <fieldset id={id} tabIndex={-1} className="min-w-0 space-y-2">
      <legend className={`${styles.label} flex w-full items-baseline justify-between gap-3`}>
        <span>{label}</span>
        <span className="text-xs font-normal text-muted tabular-nums">
          {value.length} of {max === min ? max : `up to ${max}`}
          {min > 0 && min < max && `, at least ${min}`}
        </span>
      </legend>
      {value.length > 0 && (
        <ol className="space-y-2">
          {value.map((item, index) => (
            <li key={index} className="flex items-start gap-1.5">
              <div className="min-w-0 flex-1">
                <TextField
                  compact
                  label={`${itemLabel} ${index + 1}`}
                  schema={schema.element}
                  value={item}
                  onChange={(next) => onChange(value.map((v, i) => (i === index ? next : v)))}
                  path={[...path, index]}
                />
              </div>
              <button
                type="button"
                className={`${styles.iconButton} mt-0.5`}
                aria-label={`Remove ${noun} ${index + 1}`}
                title={value.length <= min ? `At least ${min} needed` : `Remove ${noun}`}
                disabled={value.length <= min}
                onClick={() => onChange(removeAt(value, index))}
              >
                <CloseIcon />
              </button>
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        className={styles.smallButton}
        disabled={value.length >= max}
        onClick={() => onChange([...value, ""])}
      >
        <PlusIcon />
        Add {noun}
      </button>
      {error && <p className={styles.errorText}>{error}</p>}
    </fieldset>
  );
}

/**
 * One use of an image: which media it shows, its alt text, and whether it is
 * decorative. Replacing the image and setting its focal point come with
 * uploads.
 */
export function ImageField({ legend, value, onChange, path }: FieldProps<ImageUse> & { legend: string }) {
  const media = useMedia(value.mediaId);
  const field = bindFields(value, onChange, path);
  return (
    <FieldGroup legend={legend}>
      <div className="flex items-center gap-4">
        <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded bg-page">
          <Image
            src={mediaUrl(value.mediaId)}
            alt=""
            fill
            sizes="112px"
            className="object-cover"
            style={{ objectPosition: `${value.focalPoint.x}% ${value.focalPoint.y}%` }}
          />
        </div>
        <div className="min-w-0 text-sm">
          <p className="truncate font-medium text-ink">{media?.name ?? "Unknown media"}</p>
          {media && (
            <p className="text-xs text-muted tabular-nums">
              {media.width} × {media.height}
            </p>
          )}
        </div>
      </div>
      <TextField
        label="Alt text"
        schema={imageUseSchema.shape.alt}
        required={!value.decorative}
        disabled={value.decorative}
        multiline
        hint={
          value.decorative
            ? "Not used: the image is marked decorative."
            : "What the image shows here, for people who cannot see it."
        }
        {...field("alt")}
      />
      <Checkbox
        label="Decorative image"
        hint="Screen readers skip it, so it needs no alt text."
        {...field("decorative")}
      />
    </FieldGroup>
  );
}
