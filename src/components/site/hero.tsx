import { preload } from "react-dom";
import type { Hero as HeroContent } from "@/content/schema";
import { mediaUrl } from "@/media/url";
import { ContentLink } from "./content-link";
import { HeroVideo } from "./hero-video";
import { SiteImage } from "./site-image";

/** Sets ™ and ® as small raised marks, as the design does in the headline. */
function withMarks(text: string) {
  return text.split(/([™®])/).map((part, i) =>
    part === "™" || part === "®" ? (
      <sup key={i} className="relative top-[0.4em] ml-0.5 align-top font-sans text-[0.3em] font-normal leading-[1.05] not-italic lg:ml-[3px]">
        {part}
      </sup>
    ) : (
      part
    ),
  );
}

export function Hero({ hero, reserveCarouselSpace }: { hero: HeroContent; reserveCarouselSpace: boolean }) {
  const { background } = hero;
  if (background.kind === "video") {
    preload(mediaUrl(background.posterMediaId), { as: "image", fetchPriority: "high" });
  }

  return (
    <section className="hero-height relative flex flex-col overflow-hidden bg-slate text-white">
      {background.kind === "video" ? (
        <HeroVideo src={mediaUrl(background.mediaId)} poster={mediaUrl(background.posterMediaId)} />
      ) : (
        <SiteImage image={background.image} sizes="100vw" preload />
      )}
      <div aria-hidden="true" className="hero-scrim absolute inset-0" />

      {/* Top padding clears the top bar, which is laid over the hero. */}
      <div className="relative z-[1] flex min-h-0 flex-1 flex-col items-center justify-center px-5 pt-[72px] text-center lg:px-6 lg:pb-10 lg:pt-[140px]">
        <h1 className="font-serif text-[44px] font-medium italic leading-[1.05] text-white lg:text-[60px] lg:tracking-[0.01em]">
          {withMarks(hero.headline)}
        </h1>
      </div>

      {/* Bottom padding reserves the space the promo carousel overlaps. */}
      <div
        className={`relative z-[1] flex flex-col gap-2.5 px-7 lg:flex-row lg:flex-wrap lg:justify-center lg:gap-3 lg:px-6 ${
          reserveCarouselSpace ? "pb-[120px] lg:pb-[168px]" : "pb-12 lg:pb-16"
        }`}
      >
        {hero.buttons.map((button) => (
          <ContentLink
            key={button.id}
            link={button.link}
            className="glass-button flex min-h-11 items-center justify-center rounded-xl px-4 text-xs font-medium uppercase tracking-[0.12em] text-white no-underline lg:min-h-10 lg:rounded-[14px] lg:py-1.5"
          />
        ))}
      </div>
    </section>
  );
}
