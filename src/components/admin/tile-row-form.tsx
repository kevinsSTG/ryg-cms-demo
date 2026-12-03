import { tileRowSchema, tileSchema, type Tile, type TileRow } from "@/content/schema";
import { useIssueCount } from "./context";
import { bindFields, duplicateAt, expansionKey, removeAt, replaceAt, type FieldProps } from "./document-edits";
import { EnabledSwitch, TextField, UrlField } from "./fields";
import { CROP_FRAMES, ImageField } from "./image-field";
import { DeleteButton, DuplicateButton, ItemPanel } from "./item-panel";
import { countLimits } from "./limits";
import { ListHeading, SectionForm, type Expansion } from "./section-form";
import { SortableList, type DragHandleRef } from "./sortable-list";

export function TileRowForm({ value, onChange, path, expansion }: FieldProps<TileRow> & { expansion: Expansion }) {
  const field = bindFields(value, onChange, path);
  const tiles = field("tiles");
  const { max } = countLimits(tileRowSchema.shape.tiles);
  const full = value.tiles.length >= max;

  function duplicate(index: number) {
    const next = duplicateAt(value.tiles, index);
    tiles.onChange(next);
    expansion.setExpanded(expansionKey("tile", next[index + 1].id), true);
  }

  return (
    <SectionForm id="tile-row" title="Tile row" description="The “At Redtail” row of image tiles under the promo carousel.">
      <TextField label="Heading" schema={tileRowSchema.shape.heading} {...field("heading")} />
      <div className="space-y-3">
        <ListHeading
          title="Tiles"
          count={value.tiles.length}
          max={max}
          hint="Shown left to right in this order. Drag to reorder. A duplicate starts switched off."
        />
        <SortableList
          label="Tiles"
          items={value.tiles}
          onReorder={tiles.onChange}
          renderItem={(tile, index, handleRef) => (
            <TileItem
              value={tile}
              onChange={(next) => tiles.onChange(replaceAt(value.tiles, index, next))}
              onDuplicate={full ? undefined : () => duplicate(index)}
              onDelete={() => tiles.onChange(removeAt(value.tiles, index))}
              path={[...tiles.path, index]}
              handleRef={handleRef}
              expansion={expansion}
            />
          )}
        />
      </div>
    </SectionForm>
  );
}

function TileItem({
  value,
  onChange,
  onDuplicate,
  onDelete,
  path,
  handleRef,
  expansion,
}: FieldProps<Tile> & {
  onDuplicate?: () => void;
  onDelete: () => void;
  handleRef: DragHandleRef;
  expansion: Expansion;
}) {
  const field = bindFields(value, onChange, path);
  const key = expansionKey("tile", value.id);
  const name = value.title.trim() || "Untitled tile";
  const issueCount = useIssueCount(path);
  const S = tileSchema.shape;
  return (
    <ItemPanel
      handleRef={handleRef}
      name={name}
      enabled={value.enabled}
      enabledSwitch={<EnabledSwitch itemName={name} {...field("enabled")} />}
      expanded={expansion.isExpanded(key)}
      onExpandedChange={(open) => expansion.setExpanded(key, open)}
      issueCount={issueCount}
      actions={
        <>
          <DuplicateButton name={name} disabled={!onDuplicate} onDuplicate={() => onDuplicate?.()} />
          <DeleteButton name={name} kind="tile" onDelete={onDelete} />
        </>
      }
    >
      <ImageField legend="Image" frames={CROP_FRAMES.tile} {...field("image")} />
      <TextField label="Title" schema={S.title} {...field("title")} />
      <TextField label="Description" schema={S.body} {...field("body")} />
      <UrlField label="Link to" {...field("href")} />
    </ItemPanel>
  );
}
