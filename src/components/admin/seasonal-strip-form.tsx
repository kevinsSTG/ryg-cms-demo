import { seasonalStripSchema, type SeasonalStrip } from "@/content/schema";
import { bindFields, type FieldProps } from "./document-edits";
import { EnabledSwitch, LinkFields, TextField } from "./fields";
import { SectionForm } from "./section-form";

export function SeasonalStripForm({ value, onChange, path }: FieldProps<SeasonalStrip>) {
  const field = bindFields(value, onChange, path);
  const S = seasonalStripSchema.shape;
  return (
    <SectionForm
      id="seasonal-strip"
      title="Seasonal strip"
      description="The thin bar across the very top of the page."
      aside={<EnabledSwitch itemName="Seasonal strip" {...field("enabled")} />}
    >
      <TextField label="Pill label" schema={S.pillLabel} {...field("pillLabel")} />
      <TextField label="Message" schema={S.message} {...field("message")} />
      <LinkFields legend="Link" {...field("link")} />
    </SectionForm>
  );
}
