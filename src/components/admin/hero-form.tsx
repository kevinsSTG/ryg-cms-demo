import { useId, useState } from "react";
import { heroSchema, type Hero, type HeroBackground, type HeroButton } from "@/content/schema";
import { mediaKind, type MediaKind } from "@/media/limits";
import type { MediaSummary } from "@/media/summary";
import { useIssue, useIssueCount, useMedia, useMediaLibrary } from "./context";
import { bindFields, expansionKey, fieldId, removeAt, replaceAt, unusedId, type FieldProps, type Path } from "./document-edits";
import { EnabledSwitch, FieldGroup, LinkFields, TextField } from "./fields";
import { CROP_FRAMES, ImageField } from "./image-field";
import { DeleteButton, ItemPanel } from "./item-panel";
import { ChooseMediaButton, describeMedia, MediaThumbnail } from "./media-picker";
import { errorText, label as labelText } from "./styles";
import { countLimits } from "./limits";
import { AddButton, ListHeading, SectionForm, type Expansion } from "./section-form";
import { SortableList, type DragHandleRef } from "./sortable-list";

export function HeroForm({ value, onChange, path, expansion }: FieldProps<Hero> & { expansion: Expansion }) {
  const field = bindFields(value, onChange, path);
  const buttons = field("buttons");
  const { max } = countLimits(heroSchema.shape.buttons);

  function addButton() {
    const id = unusedId("hero-button", value.buttons);
    buttons.onChange([...value.buttons, { id, enabled: true, link: { label: "", href: "", newTab: false } }]);
    expansion.setExpanded(expansionKey("hero-button", id), true);
  }

  return (
    <SectionForm id="hero" title="Hero" description="The full-height opening section: its background, the headline and the hero buttons.">
      <TextField label="Headline" schema={heroSchema.shape.headline} {...field("headline")} />
      <HeroBackgroundFields {...field("background")} />
      <div className="space-y-3">
        <ListHeading
          title="Hero buttons"
          count={value.buttons.length}
          max={max}
          hint="Shown left to right in this order. Drag to reorder."
        />
        <SortableList
          label="Hero buttons"
          items={value.buttons}
          onReorder={buttons.onChange}
          renderItem={(button, index, handleRef) => (
            <HeroButtonItem
              value={button}
              onChange={(next) => buttons.onChange(replaceAt(value.buttons, index, next))}
              onDelete={() => buttons.onChange(removeAt(value.buttons, index))}
              path={[...buttons.path, index]}
              handleRef={handleRef}
              expansion={expansion}
            />
          )}
        />
        <AddButton disabled={value.buttons.length >= max} onClick={addButton}>
          Add hero button
        </AddButton>
      </div>
    </SectionForm>
  );
}

function HeroButtonItem({
  value,
  onChange,
  onDelete,
  path,
  handleRef,
  expansion,
}: FieldProps<HeroButton> & { onDelete: () => void; handleRef: DragHandleRef; expansion: Expansion }) {
  const field = bindFields(value, onChange, path);
  const key = expansionKey("hero-button", value.id);
  const name = value.link.label.trim() || "New hero button";
  const issueCount = useIssueCount(path);
  return (
    <ItemPanel
      handleRef={handleRef}
      name={name}
      enabled={value.enabled}
      enabledSwitch={<EnabledSwitch itemName={name} {...field("enabled")} />}
      expanded={expansion.isExpanded(key)}
      onExpandedChange={(open) => expansion.setExpanded(key, open)}
      issueCount={issueCount}
      actions={<DeleteButton name={name} kind="hero button" onDelete={onDelete} />}
    >
      <LinkFields {...field("link")} />
    </ItemPanel>
  );
}

type VideoBackground = Extract<HeroBackground, { kind: "video" }>;

/**
 * The hero background: a video with its poster image, or one image. Switching
 * keeps what can be kept: the poster becomes the image, and switching back
 * restores the video used before.
 */
function HeroBackgroundFields({ value, onChange, path }: FieldProps<HeroBackground>) {
  const library = useMediaLibrary();
  const [previousVideo, setPreviousVideo] = useState<VideoBackground | null>(null);
  const name = useId();

  function switchTo(kind: HeroBackground["kind"]) {
    if (kind === value.kind) return;
    if (value.kind === "video") {
      setPreviousVideo(value);
      // The hero's picture sits behind the headline, like the video, which is decorative.
      onChange({ kind: "image", image: { mediaId: value.posterMediaId, alt: "", decorative: true, focalPoint: { x: 50, y: 50 } } });
    } else {
      const newestVideo = library.items.findLast((m) => mediaKind(m.contentType) === "video");
      onChange({
        kind: "video",
        // With no video in the library at all, the field asks for one.
        mediaId: previousVideo?.mediaId ?? newestVideo?.id ?? "",
        posterMediaId: previousVideo?.posterMediaId ?? value.image.mediaId,
      });
    }
  }

  const option =
    "cursor-pointer rounded px-3 py-1 text-xs font-medium text-slate transition-colors hover:text-ink has-checked:bg-white has-checked:text-ink has-checked:shadow-xs has-focus-visible:outline-2 has-focus-visible:outline-slate";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span id={`${name}-label`} className={labelText}>
          Background
        </span>
        <div role="radiogroup" aria-labelledby={`${name}-label`} className="flex rounded-md bg-page p-0.5">
          {(["video", "image"] as const).map((kind) => (
            <label key={kind} className={option}>
              <input
                type="radio"
                name={name}
                className="sr-only"
                checked={value.kind === kind}
                onChange={() => switchTo(kind)}
              />
              {kind === "video" ? "Video" : "Image"}
            </label>
          ))}
        </div>
      </div>
      {value.kind === "video" ? (
        <FieldGroup legend="Background video">
          <MediaSlot
            label="Video"
            kind="video"
            mediaId={value.mediaId}
            hint="Played muted, slowed down and blurred behind the headline. It has no alt text: it is decorative."
            path={[...path, "mediaId"]}
            onChoose={(media) => onChange({ ...value, mediaId: media.id })}
          />
          <MediaSlot
            label="Poster image"
            kind="image"
            mediaId={value.posterMediaId}
            hint="Shown while the video loads, and instead of it for visitors who prefer reduced motion."
            path={[...path, "posterMediaId"]}
            onChoose={(media) => onChange({ ...value, posterMediaId: media.id })}
          />
        </FieldGroup>
      ) : (
        <ImageField
          legend="Background image"
          frames={CROP_FRAMES.heroImage}
          value={value.image}
          onChange={(image) => onChange({ ...value, image })}
          path={[...path, "image"]}
        />
      )}
    </div>
  );
}

/** One media file in a slot that has no alt text or focal point, such as the hero video. */
function MediaSlot({
  label,
  kind,
  mediaId,
  hint,
  path,
  onChoose,
}: {
  label: string;
  kind: MediaKind;
  mediaId: string;
  hint: string;
  path: Path;
  onChoose: (media: MediaSummary) => void;
}) {
  const media = useMedia(mediaId);
  const error = useIssue(path);
  return (
    <div id={fieldId(path)} tabIndex={-1} className="flex flex-wrap items-start gap-x-4 gap-y-3 outline-none">
      <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded bg-page">
        {media && <MediaThumbnail media={media} sizes="112px" />}
      </div>
      <div className="min-w-40 flex-1 space-y-1.5 text-sm">
        <p className="text-xs font-semibold text-slate">{label}</p>
        <div>
          <p className="truncate font-medium text-ink">{media?.name ?? `No ${kind} chosen`}</p>
          {media && <p className="text-xs text-muted tabular-nums">{describeMedia(media)}</p>}
        </div>
        <p className="text-xs text-muted">{hint}</p>
        {error && <p className={errorText}>Choose {kind === "image" ? "an image" : "a video"}.</p>}
        <ChooseMediaButton kind={kind} currentId={mediaId || null} onChoose={onChoose}>
          Replace {kind}
        </ChooseMediaButton>
      </div>
    </div>
  );
}
