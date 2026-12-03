import type { CSSProperties } from "react";
import type { ResolvedContent } from "@/content/resolve";
import { Hero } from "./hero";
import { PromoCarousel } from "./promo-carousel";
import { SeasonalStrip } from "./seasonal-strip";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { TileRow } from "./tile-row";
import { VisitStrip } from "./visit-strip";

/**
 * The whole landing page, rendered from content that has already been resolved
 * for one moment. Used by the public page and, later, by the admin preview.
 */
export function LandingPage({ content }: { content: ResolvedContent }) {
  const { seasonalStrip, hero, promoSlides, tileRow } = content;
  // The hero fills the first screen below the seasonal strip.
  const stripHeight = { "--strip-h": seasonalStrip ? "44px" : "0px" } as CSSProperties;

  return (
    <div style={stripHeight}>
      {seasonalStrip && <SeasonalStrip strip={seasonalStrip} />}
      <div className="relative">
        <SiteHeader />
        <main>
          <Hero hero={hero} reserveCarouselSpace={promoSlides.length > 0} />
          {promoSlides.length > 0 && <PromoCarousel slides={promoSlides} />}
          <TileRow tileRow={tileRow} />
          <VisitStrip />
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
