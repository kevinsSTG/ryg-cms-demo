import Image from "next/image";
import { heroSchema, type Hero, type HeroBackground, type HeroButton } from "@/content/schema";
import { mediaUrl } from "@/media/url";
import { useIssueCount, useMedia } from "./context";
import { bindFields, expansionKey, removeAt, replaceAt, unusedId, type FieldProps } from "./document-edits";
import { EnabledSwitch, FieldGroup, LinkFields, TextField } from "./fields";
import { DeleteButton, ItemPanel } from "./item-panel";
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
    <SectionForm id="hero" title="Hero" description="The full-height opening section with the headline and hero buttons.">
      <TextField label="Headline" schema={heroSchema.shape.headline} {...field("headline")} />
      <HeroBackgroundSummary background={value.background} />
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

/** The hero background, shown but not yet replaceable from the admin. */
function HeroBackgroundSummary({ background }: { background: HeroBackground }) {
  const posterId = background.kind === "video" ? background.posterMediaId : background.image.mediaId;
  const media = useMedia(background.kind === "video" ? background.mediaId : background.image.mediaId);
  return (
    <FieldGroup legend="Background">
      <div className="flex items-center gap-4">
        <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded bg-page">
          <Image src={mediaUrl(posterId)} alt="" fill sizes="112px" className="object-cover" />
        </div>
        <div className="min-w-0 text-sm">
          <p className="truncate font-medium text-ink">{media?.name ?? "Unknown media"}</p>
          <p className="text-xs text-muted">
            {background.kind === "video"
              ? "Video, played muted and blurred behind the headline."
              : "Image behind the headline."}
          </p>
        </div>
      </div>
    </FieldGroup>
  );
}
