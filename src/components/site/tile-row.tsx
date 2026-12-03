import type { TileRow as TileRowContent } from "@/content/schema";
import { ScrollRow } from "./scroll-row";
import { SiteImage } from "./site-image";

export function TileRow({ tileRow }: { tileRow: TileRowContent }) {
  if (tileRow.tiles.length === 0) return null;

  return (
    <section
      aria-labelledby="tile-row-heading"
      className="mx-auto flex max-w-[1200px] flex-col gap-[18px] py-12 lg:gap-6 lg:px-6 lg:pb-20 lg:pt-16"
    >
      <ScrollRow
        label="tiles"
        heading={
          <h2 id="tile-row-heading" className="font-display text-[37px] leading-none text-ink lg:text-[42px]">
            {tileRow.heading}
          </h2>
        }
      >
        {tileRow.tiles.map((tile) => (
          <a
            key={tile.id}
            href={tile.href}
            className="group relative flex h-[400px] w-[290px] shrink-0 snap-start flex-col overflow-hidden rounded-[14px] bg-slate text-white no-underline lg:h-auto lg:min-h-[440px] lg:w-[min(360px,82vw)]"
          >
            <SiteImage
              image={tile.image}
              sizes="(min-width: 1024px) 360px, 290px"
              className="transition-transform duration-500 group-hover:scale-[1.04]"
            />
            <span aria-hidden="true" className="tile-scrim absolute inset-0" />
            <span className="relative px-5 pt-5 font-display text-[30px] leading-[0.95] lg:px-6 lg:pt-6 lg:text-[33px]">
              {tile.title}
            </span>
            <span className="relative mt-auto px-5 pb-5 text-sm leading-[1.45] text-page lg:px-6 lg:pb-6 lg:leading-normal">
              {tile.body}
            </span>
          </a>
        ))}
      </ScrollRow>
    </section>
  );
}
