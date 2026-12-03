import type { SeasonalStrip as SeasonalStripContent } from "@/content/schema";
import { ContentLink } from "./content-link";
import { ArrowRightIcon } from "./icons";

export function SeasonalStrip({ strip }: { strip: SeasonalStripContent }) {
  return (
    <ContentLink
      link={strip.link}
      className="flex min-h-11 flex-wrap items-center justify-center gap-x-2 gap-y-1.5 bg-night px-4 py-2.5 text-center text-[13px] text-white no-underline lg:gap-x-3.5 lg:px-6 lg:text-sm"
    >
      <span className="rounded-full bg-accent px-2 py-[3px] text-[11px] font-bold lg:px-[9px] lg:text-xs">
        {strip.pillLabel}
      </span>
      <span>{strip.message}</span>
      <span className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-[3px]">
        {strip.link.label}
        <ArrowRightIcon size={15} className="hidden lg:block" />
      </span>
    </ContentLink>
  );
}
