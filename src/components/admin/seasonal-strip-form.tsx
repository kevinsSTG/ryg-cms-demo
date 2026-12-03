import { seasonalStripSchema, type SeasonalStrip } from "@/content/schema";
import { bindFields, type FieldProps } from "./document-edits";
import { EnabledSwitch, LinkFields, TextField } from "./fields";
import { ItemStateBadge, ScheduleFields } from "./schedule-fields";
import { SectionForm } from "./section-form";

export function SeasonalStripForm({ value, onChange, path }: FieldProps<SeasonalStrip>) {
  const field = bindFields(value, onChange, path);
  const S = seasonalStripSchema.shape;
  return (
    <SectionForm
      id="seasonal-strip"
      title="Seasonal strip"
      description="The thin bar across the very top of the page."
      aside={
        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
          <ItemStateBadge item={value} />
          <EnabledSwitch itemName="Seasonal strip" {...field("enabled")} />
        </div>
      }
    >
      <ScheduleFields {...field("schedule")} />
      <TextField label="Pill label" schema={S.pillLabel} {...field("pillLabel")} />
      <TextField label="Message" schema={S.message} {...field("message")} />
      <LinkFields legend="Link" {...field("link")} />
    </SectionForm>
  );
}
