import { useId, type ReactNode } from "react";
import {
  contentDocumentSchema,
  giftCardSlideSchema,
  offerSchema,
  saleDetailsSchema,
  saleSlideSchema,
  standardSlideSchema,
  type ContentDocument,
  type GiftCardSlide,
  type Offer,
  type PromoSlide,
  type SaleDetails,
  type SaleSlide,
  type StandardSlide,
} from "@/content/schema";
import { useIssueCount } from "./context";
import {
  bindFields,
  duplicateAt,
  fieldId,
  expansionKey,
  removeAt,
  replaceAt,
  type FieldProps,
  type Path,
} from "./document-edits";
import { Checkbox, EnabledSwitch, FieldGroup, LinkFields, StringListField, TextField } from "./fields";
import { CloseIcon } from "./icons";
import { CROP_FRAMES, ImageField } from "./image-field";
import { DeleteButton, DuplicateButton, ItemPanel } from "./item-panel";
import { countLimits } from "./limits";
import { ItemStateBadge, ScheduleFields } from "./schedule-fields";
import { AddButton, ListHeading, SectionForm, type Expansion } from "./section-form";
import { SortableList, type DragHandleRef } from "./sortable-list";
import { iconButton } from "./styles";

type Slides = ContentDocument["promoCarousel"]["slides"];

const SLIDE_LAYOUT_NAMES: Record<PromoSlide["type"], string> = {
  standard: "Standard slide",
  giftCard: "Gift card slide",
  sale: "Sale slide",
};

export function PromoCarouselForm({ value, onChange, path, expansion }: FieldProps<Slides> & { expansion: Expansion }) {
  const { max } = countLimits(contentDocumentSchema.shape.promoCarousel.shape.slides);
  const full = value.length >= max;

  function duplicate(index: number) {
    const next = duplicateAt(value, index);
    onChange(next);
    expansion.setExpanded(expansionKey("slide", next[index + 1].id), true);
  }

  return (
    <SectionForm
      id="promo-carousel"
      title="Promo carousel"
      description="The section under the hero that shows one promo slide at a time."
    >
      <div className="space-y-3">
        <ListHeading
          title="Promo slides"
          count={value.length}
          max={max}
          hint="Shown in this order; the first is shown first. Drag to reorder. A duplicate starts switched off."
        />
        <SortableList
          label="Promo slides"
          items={value}
          onReorder={onChange}
          renderItem={(slide, index, handleRef) => (
            <SlideItem
              value={slide}
              onChange={(next) => onChange(replaceAt(value, index, next))}
              onDuplicate={full ? undefined : () => duplicate(index)}
              onDelete={() => onChange(removeAt(value, index))}
              path={[...path, index]}
              handleRef={handleRef}
              expansion={expansion}
            />
          )}
        />
      </div>
    </SectionForm>
  );
}

function SlideItem({
  value,
  onChange,
  onDuplicate,
  onDelete,
  path,
  handleRef,
  expansion,
}: FieldProps<PromoSlide> & {
  onDuplicate?: () => void;
  onDelete: () => void;
  handleRef: DragHandleRef;
  expansion: Expansion;
}) {
  const key = expansionKey("slide", value.id);
  const name = value.title.trim() || "Untitled slide";
  const issueCount = useIssueCount(path);
  return (
    <ItemPanel
      handleRef={handleRef}
      name={name}
      badge={SLIDE_LAYOUT_NAMES[value.type]}
      state={<ItemStateBadge item={value} />}
      enabled={value.enabled}
      enabledSwitch={
        <EnabledSwitch
          itemName={name}
          value={value.enabled}
          onChange={(enabled) => onChange({ ...value, enabled })}
          path={[...path, "enabled"]}
        />
      }
      expanded={expansion.isExpanded(key)}
      onExpandedChange={(open) => expansion.setExpanded(key, open)}
      issueCount={issueCount}
      actions={
        <>
          <DuplicateButton name={name} disabled={!onDuplicate} onDuplicate={() => onDuplicate?.()} />
          <DeleteButton name={name} kind="slide" onDelete={onDelete} />
        </>
      }
    >
      <ScheduleFields
        value={value.schedule}
        onChange={(schedule) => onChange({ ...value, schedule })}
        path={[...path, "schedule"]}
      />
      {value.type === "standard" && <StandardSlideFields value={value} onChange={onChange} path={path} />}
      {value.type === "giftCard" && <GiftCardSlideFields value={value} onChange={onChange} path={path} />}
      {value.type === "sale" && <SaleSlideFields value={value} onChange={onChange} path={path} />}
    </ItemPanel>
  );
}

// ---------------------------------------------------------------------------
// The three slide layouts

function StandardSlideFields({ value, onChange, path }: FieldProps<StandardSlide>) {
  const field = bindFields(value, onChange, path);
  const S = standardSlideSchema.shape;
  return (
    <>
      <ImageField legend="Photo" frames={CROP_FRAMES.standardSlide} {...field("image")} />
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <TextField label="Tag" schema={S.tag} {...field("tag")} />
        <TextField label="Title" schema={S.title} {...field("title")} />
        <TextField label="Subtitle" schema={S.subtitle} {...field("subtitle")} />
        <TextField label="Price" schema={S.price} hint="Shown beside the subtitle." {...field("price")} />
      </div>
      <StringListField label="Bullets" itemLabel="Bullet" schema={S.bullets} {...field("bullets")} />
      <TextField label="Note" schema={S.note} multiline={false} hint="One line; hidden on phones." {...field("note")} />
      <LinkFields legend="Primary button" {...field("primary")} />
      <LinkFields legend="Secondary button" {...field("secondary")} />
    </>
  );
}

function GiftCardSlideFields({ value, onChange, path }: FieldProps<GiftCardSlide>) {
  const field = bindFields(value, onChange, path);
  const S = giftCardSlideSchema.shape;
  return (
    <>
      <p className="rounded-md bg-page px-3 py-2 text-xs text-muted">
        The illustrated Redtail gift card takes the place of a photo on this slide.
      </p>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <TextField label="Tag" schema={S.tag} {...field("tag")} />
        <TextField label="Title" schema={S.title} {...field("title")} />
        <TextField label="Subtitle" schema={S.subtitle} {...field("subtitle")} />
      </div>
      <StringListField label="Bullets" itemLabel="Bullet" schema={S.bullets} {...field("bullets")} />
      <TextField label="Note" schema={S.note} multiline={false} hint="One line; hidden on phones." {...field("note")} />
      <LinkFields legend="Primary button" {...field("primary")} />
      <LinkFields legend="Secondary button" {...field("secondary")} />
    </>
  );
}

function SaleSlideFields({ value, onChange, path }: FieldProps<SaleSlide>) {
  const field = bindFields(value, onChange, path);
  const offers = field("offers");
  const S = saleSlideSchema.shape;
  return (
    <>
      <ImageField legend="Photo" frames={CROP_FRAMES.saleSlide} {...field("image")} />
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <TextField label="Date badge" schema={S.badge} hint="For example THROUGH DEC. 24" {...field("badge")} />
        <TextField label="Tag" schema={S.tag} {...field("tag")} />
      </div>
      <TextField label="Title" schema={S.title} {...field("title")} />
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <TextField label="Headline offer" schema={S.offerHeadline} {...field("offerHeadline")} />
        <TextField label="Offer subline" schema={S.offerSubline} {...field("offerSubline")} />
      </div>
      <LinkFields legend="Primary button" {...field("primary")} />
      <TextField
        label="Sale details button label"
        schema={S.detailsButtonLabel}
        hint="Opens sale details."
        {...field("detailsButtonLabel")}
      />
      {value.offers.map((offer, index) => (
        <OfferFields
          key={index}
          number={index + 1}
          value={offer}
          onChange={(next) => offers.onChange(replaceAt(value.offers, index, next))}
          path={[...offers.path, index]}
        />
      ))}
      <TextField label="Fine print" schema={S.finePrint} {...field("finePrint")} />
      <SaleDetailsFields {...field("details")} />
    </>
  );
}

function OfferFields({ number, value, onChange, path }: FieldProps<Offer> & { number: number }) {
  const field = bindFields(value, onChange, path);
  const link = field("link");
  const S = offerSchema.shape;
  return (
    <FieldGroup legend={`Offer ${number}`}>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
        <TextField label="Figure" schema={S.figure} hint="For example 50%" {...field("figure")} />
        <TextField label="Title" schema={S.title} {...field("title")} />
      </div>
      <TextField label="Text on the slide" schema={S.summary} {...field("summary")} />
      <TextField label="Text in sale details" schema={S.detail} {...field("detail")} />
      <Checkbox
        label="Link this offer"
        value={value.link !== null}
        onChange={(on) => link.onChange(on ? { label: "", href: "", newTab: false } : null)}
        path={[...path, "hasLink"]}
      />
      {value.link && <LinkFields value={value.link} onChange={link.onChange} path={link.path} />}
    </FieldGroup>
  );
}

// ---------------------------------------------------------------------------
// Sale details

function SaleDetailsFields({ value, onChange, path }: FieldProps<SaleDetails>) {
  const field = bindFields(value, onChange, path);
  const sections = field("sections");
  const coupons = field("coupons");
  const S = saleDetailsSchema.shape;
  const maxSections = countLimits(S.sections).max;
  const maxCoupons = countLimits(S.coupons).max;
  const headingId = useId();
  return (
    <div role="group" aria-labelledby={headingId} className="space-y-5 border-t border-line-soft pt-5">
      <div>
        <h3 id={headingId} className="text-sm font-semibold text-ink">
          Sale details
        </h3>
        <p className="mt-0.5 text-xs text-muted">The full description of the sale, opened from the sale slide.</p>
      </div>
      <TextField label="Date line" schema={S.dateLine} {...field("dateLine")} />
      <TextField label="Introduction" schema={S.intro} {...field("intro")} />

      {value.sections.map((section, index) => (
        <RemovableGroup
          key={index}
          legend={`Section ${index + 1}`}
          path={[...sections.path, index]}
          onRemove={() => sections.onChange(removeAt(value.sections, index))}
        >
          <SaleSectionFields
            value={section}
            onChange={(next) => sections.onChange(replaceAt(value.sections, index, next))}
            path={[...sections.path, index]}
          />
        </RemovableGroup>
      ))}
      <AddButton
        disabled={value.sections.length >= maxSections}
        onClick={() => sections.onChange([...value.sections, { heading: "", bullets: [""], footnote: "" }])}
      >
        Add section
      </AddButton>

      {value.coupons.map((coupon, index) => {
        const couponPath = [...coupons.path, index];
        const couponField = bindFields(
          coupon,
          (next) => coupons.onChange(replaceAt(value.coupons, index, next)),
          couponPath,
        );
        const C = S.coupons.element.shape;
        return (
          <RemovableGroup
            key={index}
            legend={`Coupon ${index + 1}`}
            path={couponPath}
            onRemove={() => coupons.onChange(removeAt(value.coupons, index))}
          >
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <TextField label="Tag" schema={C.tag} {...couponField("tag")} />
              <TextField label="Title" schema={C.title} {...couponField("title")} />
            </div>
            <TextField label="Text" schema={C.body} {...couponField("body")} />
          </RemovableGroup>
        );
      })}
      <AddButton
        disabled={value.coupons.length >= maxCoupons}
        onClick={() => coupons.onChange([...value.coupons, { tag: "", title: "", body: "" }])}
      >
        Add coupon
      </AddButton>

      <StringListField label="Fine print" itemLabel="Paragraph" schema={S.finePrint} {...field("finePrint")} />
    </div>
  );
}

function SaleSectionFields({ value, onChange, path }: FieldProps<SaleDetails["sections"][number]>) {
  const field = bindFields(value, onChange, path);
  const S = saleDetailsSchema.shape.sections.element.shape;
  return (
    <>
      <TextField label="Heading" schema={S.heading} multiline={false} {...field("heading")} />
      <StringListField label="Items" itemLabel="Item" schema={S.bullets} {...field("bullets")} />
      <TextField label="Footnote" schema={S.footnote} {...field("footnote")} />
    </>
  );
}

/** A group of fields for one entry in a list, with a button that removes the entry. */
function RemovableGroup({
  legend,
  path,
  onRemove,
  children,
}: {
  legend: string;
  /** Where the entry sits, so "show the first problem" can find the group. */
  path: Path;
  onRemove: () => void;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <FieldGroup legend={legend} id={fieldId(path)}>
        {children}
      </FieldGroup>
      <button
        type="button"
        className={`${iconButton} absolute top-1.5 right-1.5`}
        aria-label={`Remove ${legend.toLowerCase()}`}
        title="Remove"
        onClick={onRemove}
      >
        <CloseIcon />
      </button>
    </div>
  );
}
