import Image from "next/image";
import { useRef } from "react";
import { imageUseSchema, type FocalPoint, type ImageUse } from "@/content/schema";
import type { MediaSummary } from "@/media/summary";
import { mediaUrl } from "@/media/url";
import { useIssue, useMedia } from "./context";
import { bindFields, fieldId, type FieldProps } from "./document-edits";
import { Checkbox, FieldGroup, TextField } from "./fields";
import { ChooseMediaButton, describeMedia } from "./media-picker";
import * as styles from "./styles";

// One use of an image: which media it shows, where its focal point is, its
// alt text, and whether it is decorative.

/** A frame the image is cropped to on the page, in CSS pixels. */
export type CropFrame = { label: string; width: number; height: number };

/** Roughly the frames each kind of image fills on the page, from the site's CSS. */
export const CROP_FRAMES = {
  heroImage: [
    { label: "Desktop", width: 1440, height: 900 },
    { label: "Phone", width: 390, height: 700 },
  ],
  standardSlide: [
    { label: "Desktop", width: 484, height: 360 },
    { label: "Phone", width: 390, height: 200 },
  ],
  saleSlide: [
    { label: "Desktop", width: 460, height: 548 },
    { label: "Phone", width: 390, height: 200 },
  ],
  tile: [
    { label: "Desktop", width: 360, height: 440 },
    { label: "Phone", width: 290, height: 400 },
  ],
} satisfies Record<string, CropFrame[]>;

const CENTRE: FocalPoint = { x: 50, y: 50 };

export function ImageField({
  legend,
  frames,
  value,
  onChange,
  path,
}: FieldProps<ImageUse> & { legend: string; frames: readonly CropFrame[] }) {
  const media = useMedia(value.mediaId);
  const field = bindFields(value, onChange, path);
  const focal = field("focalPoint");

  // A new image needs its own alt text and focal point: the old ones
  // describe and frame a different picture.
  function replace(chosen: MediaSummary) {
    if (chosen.id === value.mediaId) return;
    onChange({ ...value, mediaId: chosen.id, alt: "", focalPoint: CENTRE });
    if (!value.decorative) requestAnimationFrame(() => document.getElementById(fieldId([...path, "alt"]))?.focus());
  }

  return (
    <FieldGroup legend={legend}>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <FocalPointPicker mediaId={value.mediaId} media={media} {...focal} />
        <div className="min-w-40 flex-1 space-y-2.5 text-sm">
          <div>
            <p className="truncate font-medium text-ink">{media?.name ?? "Unknown media"}</p>
            {media && <p className="text-xs text-muted tabular-nums">{describeMedia(media)}</p>}
          </div>
          <ChooseMediaButton kind="image" currentId={value.mediaId} onChoose={replace}>
            Replace image
          </ChooseMediaButton>
        </div>
      </div>
      <FocalPointFields frames={frames} mediaId={value.mediaId} {...focal} />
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

/** The largest the picker gets. */
const PICKER_MAX = { width: 240, height: 180 };

/**
 * The whole image, uncropped, with the focal point marked. Clicking or
 * dragging moves the focal point; the number fields below do the same from
 * the keyboard.
 */
function FocalPointPicker({
  mediaId,
  media,
  value,
  onChange,
}: FieldProps<FocalPoint> & { mediaId: string; media: MediaSummary | undefined }) {
  const box = useRef<HTMLDivElement>(null);
  const ratio = media && media.width > 0 && media.height > 0 ? media.width / media.height : 4 / 3;
  const width = Math.round(Math.min(PICKER_MAX.width, PICKER_MAX.height * ratio));
  const height = Math.round(width / ratio);

  function moveTo(clientX: number, clientY: number) {
    const rect = box.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = clampPercent(((clientX - rect.left) / rect.width) * 100);
    const y = clampPercent(((clientY - rect.top) / rect.height) * 100);
    if (x !== value.x || y !== value.y) onChange({ x, y });
  }

  return (
    <div
      ref={box}
      title="Click or drag to set the focal point"
      className="relative shrink-0 cursor-crosshair touch-none overflow-hidden rounded bg-page select-none"
      style={{ width, height }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        moveTo(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) moveTo(event.clientX, event.clientY);
      }}
    >
      <Image src={mediaUrl(mediaId)} alt="" fill sizes={`${PICKER_MAX.width}px`} draggable={false} className="pointer-events-none object-cover" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-white/20 shadow-[0_0_0_1px_rgba(0,0,0,0.45),0_2px_6px_rgba(0,0,0,0.35)]"
        style={{ left: `${value.x}%`, top: `${value.y}%` }}
      />
    </div>
  );
}

/** The focal point as numbers, and how the image crops into the page's frames around it. */
function FocalPointFields({
  frames,
  mediaId,
  value,
  onChange,
  path,
}: FieldProps<FocalPoint> & { frames: readonly CropFrame[]; mediaId: string }) {
  const id = fieldId(path);
  return (
    <div className="space-y-3">
      <div>
        <p id={`${id}-label`} className={styles.label}>
          Focal point
        </p>
        <p id={`${id}-hint`} className="mt-0.5 text-xs text-muted">
          The spot that must stay in view when the image is cropped to fill a frame. Click or drag on the image, or
          enter percentages from the top-left corner.
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <div role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`} className="flex gap-3">
          <PercentInput label="Across" value={value.x} onChange={(x) => onChange({ ...value, x })} path={[...path, "x"]} />
          <PercentInput label="Down" value={value.y} onChange={(y) => onChange({ ...value, y })} path={[...path, "y"]} />
        </div>
        <div className="flex flex-wrap items-end gap-3" aria-label="How the image is cropped" role="group">
          {frames.map((frame) => (
            <figure key={frame.label} className="space-y-1">
              <div
                className="relative overflow-hidden rounded-sm bg-page ring-1 ring-line-soft"
                style={{ height: 56, width: Math.round((56 * frame.width) / frame.height) }}
              >
                <Image
                  src={mediaUrl(mediaId)}
                  alt=""
                  fill
                  sizes="120px"
                  className="object-cover"
                  style={{ objectPosition: `${value.x}% ${value.y}%` }}
                />
              </div>
              <figcaption className="text-[11px] text-muted">{frame.label}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}

function PercentInput({ label, value, onChange, path }: FieldProps<number> & { label: string }) {
  const id = fieldId(path);
  const error = useIssue(path);
  return (
    <div className="w-24">
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={100}
          step={1}
          value={value}
          aria-invalid={error ? true : undefined}
          onChange={(event) => {
            const next = event.target.valueAsNumber;
            if (Number.isFinite(next)) onChange(clampPercent(next));
          }}
          className={`${styles.input} pr-7 tabular-nums`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">%</span>
      </div>
    </div>
  );
}

const clampPercent = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
