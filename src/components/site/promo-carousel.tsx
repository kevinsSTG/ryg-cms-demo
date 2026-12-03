import Image from "next/image";
import type { GiftCardSlide, Link, PromoSlide, SaleSlide, StandardSlide } from "@/content/schema";
import logo from "./brand/logo.png";
import { Carousel } from "./carousel";
import { ContentLink } from "./content-link";
import { CheckIcon } from "./icons";
import { SaleDetails } from "./sale-details";
import { SaleDetailsDialog } from "./sale-details-dialog";
import { SiteImage } from "./site-image";
import { primaryButton, secondaryButton, tagPill, textLink } from "./styles";

export function PromoCarousel({ slides }: { slides: PromoSlide[] }) {
  return (
    <Carousel
      labels={slides.map((slide) => slide.title)}
      slides={slides.map((slide) => (
        <PromoSlideView key={slide.id} slide={slide} />
      ))}
    />
  );
}

function PromoSlideView({ slide }: { slide: PromoSlide }) {
  switch (slide.type) {
    case "standard":
      return <StandardSlideView slide={slide} />;
    case "giftCard":
      return <GiftCardSlideView slide={slide} />;
    case "sale":
      return <SaleSlideView slide={slide} />;
  }
}

const card = "flex h-full flex-col overflow-hidden rounded-[14px] bg-white shadow-card";

// Standard and gift card slides: picture on the left (top on phones), text on
// the right. 360px tall on desktop and 560px on phones, stretched when a
// taller slide shares the carousel.
const pictureAndText = `${card} min-h-[560px] lg:grid lg:min-h-[360px] lg:grid-cols-[42%_minmax(0,1fr)]`;

function StandardSlideView({ slide }: { slide: StandardSlide }) {
  return (
    <article className={pictureAndText}>
      <div className="relative h-[200px] flex-none lg:h-auto">
        <SiteImage image={slide.image} sizes="(min-width: 1024px) 484px, 100vw" />
      </div>
      <SlideText {...slide} />
    </article>
  );
}

function GiftCardSlideView({ slide }: { slide: GiftCardSlide }) {
  return (
    <article className={pictureAndText}>
      <div aria-hidden="true" className="relative h-[200px] flex-none overflow-hidden bg-slate lg:h-auto">
        <div className="absolute left-1/2 top-1/2 -ml-[90px] -mt-[58px] h-[126px] w-[200px] rotate-[7deg] rounded-xl border border-[#4F565D] bg-[#2A2F34] lg:-ml-32 lg:-mt-[82px] lg:h-[176px] lg:w-[280px] lg:rounded-[14px]" />
        <div className="absolute left-1/2 top-1/2 -ml-[110px] -mt-[68px] flex h-[126px] w-[200px] -rotate-[4deg] flex-col justify-between rounded-xl bg-accent px-4 py-3.5 shadow-[0_16px_30px_rgba(0,0,0,0.4)] lg:-ml-[152px] lg:-mt-24 lg:h-[176px] lg:w-[280px] lg:rounded-[14px] lg:px-[22px] lg:py-5 lg:shadow-[0_20px_40px_rgba(0,0,0,0.4)]">
          <Image src={logo} alt="" className="h-10 w-auto self-start lg:h-14" />
          <span className="flex items-end justify-between">
            <span className="font-display text-[22px] text-white lg:text-[30px]">GIFT CARD</span>
            <span className="hidden text-xs text-[#FBE3E0] lg:inline">Redtail Golf Center</span>
          </span>
        </div>
      </div>
      <SlideText {...slide} price="" />
    </article>
  );
}

function SlideText(props: {
  tag: string;
  title: string;
  subtitle: string;
  price: string;
  bullets: string[];
  note: string;
  primary: Link;
  secondary: Link;
}) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2.5 overflow-hidden p-5 lg:px-9 lg:py-7">
      <span className={tagPill}>{props.tag}</span>
      <h2 className="font-display text-[32px] leading-[0.95] text-ink lg:truncate lg:text-[35px]">{props.title}</h2>
      <p className="flex min-h-[22px] items-baseline gap-2.5 lg:h-[34px] lg:gap-3">
        <span className="text-sm font-semibold lg:text-[15px]">{props.subtitle}</span>
        {props.price && (
          <span className="font-display text-[30px] leading-none text-accent lg:text-[35px]">{props.price}</span>
        )}
      </p>
      <ul className="flex flex-col gap-1.5 text-sm text-body-2 lg:grid lg:grid-cols-2 lg:gap-x-6">
        {props.bullets.map((bullet) => (
          <li key={bullet} className="flex items-center gap-2">
            <CheckIcon size={16} className="shrink-0 text-body" />
            {bullet}
          </li>
        ))}
      </ul>
      {/* The phone layout has no room for the note. */}
      <p className="hidden truncate text-sm text-muted lg:block">{props.note}</p>
      <div className="mt-auto flex flex-col gap-2 lg:flex-row lg:gap-3">
        <ContentLink link={props.primary} className={primaryButton} />
        <ContentLink link={props.secondary} className={secondaryButton} />
      </div>
    </div>
  );
}

function SaleSlideView({ slide }: { slide: SaleSlide }) {
  const titleId = `sale-details-${slide.id}`;
  return (
    <article className={`${card} lg:min-h-[548px]`}>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row lg:flex-wrap">
        <div className="relative h-[200px] flex-none bg-slate lg:h-auto lg:min-h-[340px] lg:flex-[2_1_340px]">
          <SiteImage image={slide.image} sizes="(min-width: 1024px) 500px, 100vw" />
          <span className="absolute left-4 top-4 rounded-full bg-accent px-3 py-[7px] text-xs font-bold tracking-[0.12em] text-white lg:left-5 lg:top-5">
            {slide.badge}
          </span>
        </div>
        <div className="flex min-w-0 flex-col gap-3 p-5 lg:flex-[3_1_460px] lg:px-9 lg:py-8">
          <span className={tagPill}>{slide.tag}</span>
          <h2 className="font-display text-[34px] leading-[0.95] text-ink lg:text-[46px]">{slide.title}</h2>
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-[42px] leading-none text-accent lg:text-[56px]">{slide.offerHeadline}</span>
            <span className="text-[15px] font-semibold text-body-2">{slide.offerSubline}</span>
          </p>
          <div className="mt-1.5 flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:gap-3">
            <ContentLink link={slide.primary} className={primaryButton} />
            <SaleDetailsDialog label={slide.detailsButtonLabel} titleId={titleId}>
              <SaleDetails slide={slide} titleId={titleId} />
            </SaleDetailsDialog>
          </div>
        </div>
      </div>
      <ul className="grid border-t border-line-soft lg:grid-cols-3">
        {slide.offers.map((offer) => (
          <li
            key={offer.title}
            className="flex items-start gap-4 border-line-soft px-5 py-5 not-last:border-b lg:px-7 lg:py-6 lg:not-last:border-b-0 lg:not-last:border-r"
          >
            <span className="font-display text-[42px] leading-[0.9] text-accent">{offer.figure}</span>
            <span className="flex flex-col gap-1">
              <span className="font-display text-[21px] leading-none text-ink">{offer.title}</span>
              <span className="text-sm leading-normal text-body-2">{offer.summary}</span>
              {offer.link && (
                <ContentLink link={offer.link} className={`${textLink} py-1`}>
                  {offer.link.label} →
                </ContentLink>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p className="bg-page px-5 py-3 text-xs text-muted lg:px-7">{slide.finePrint}</p>
    </article>
  );
}
