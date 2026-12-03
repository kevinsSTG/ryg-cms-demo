import type { SaleSlide } from "@/content/schema";
import { BUSINESS } from "./business";
import { ContentLink } from "./content-link";
import { CloseIcon } from "./icons";
import { PrintableCoupon } from "./printable-coupon";
import { tagPill, textLink } from "./styles";

const heading = "font-display text-[30px] leading-none text-ink";
const paragraph = "text-sm leading-[1.6] text-body-2";

/** The full description of a sale, shown in a dialog opened from its sale slide. */
export function SaleDetails({ slide, titleId }: { slide: SaleSlide; titleId: string }) {
  const details = slide.details;

  return (
    <>
      <div className="flex items-center justify-between gap-4 bg-night px-5 py-4 text-white lg:px-7 lg:py-[18px]">
        <p className="inline-flex flex-wrap items-center gap-2.5">
          <span className="rounded-full bg-accent px-2.5 py-[5px] text-xs font-bold tracking-[0.12em]">{slide.tag}</span>
          <span className="text-sm">{details.dateLine}</span>
        </p>
        <form method="dialog">
          <button
            aria-label="Close sale details"
            className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/30 text-white"
          >
            <CloseIcon size={18} />
          </button>
        </form>
      </div>

      <div className="flex flex-col gap-8 px-5 pb-8 pt-7 lg:px-9 lg:pb-9 lg:pt-8">
        <div className="flex flex-col gap-3">
          <h2 id={titleId} className="font-display text-[34px] leading-[0.95] text-ink lg:text-[46px]">
            {slide.title}
          </h2>
          <p className="max-w-[760px] text-[15px] leading-[1.6] text-body-2">{details.intro}</p>
        </div>

        <ul className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))]">
          {slide.offers.map((offer) => (
            <li key={offer.title} className="flex flex-col gap-2 rounded-xl border border-line-soft bg-white px-[22px] py-5">
              <span className="font-display text-[39px] leading-[0.9] text-accent">{offer.figure}</span>
              <h3 className="font-display text-2xl leading-none text-ink">{offer.title}</h3>
              <p className={paragraph}>{offer.detail}</p>
              {offer.link && (
                <ContentLink link={offer.link} className={`${textLink} self-start py-1`}>
                  {offer.link.label} →
                </ContentLink>
              )}
            </li>
          ))}
        </ul>

        {details.sections.map((section) => (
          <section key={section.heading} className="flex flex-col gap-3.5 first-of-type:pt-1">
            <h3 className={heading}>{section.heading}</h3>
            <ul className="grid list-disc gap-x-7 gap-y-1.5 pl-[18px] text-sm leading-normal text-body-2 lg:grid-cols-2">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            {section.footnote && <p className={paragraph}>{section.footnote}</p>}
          </section>
        ))}

        {details.coupons.length > 0 && (
          <section className="flex flex-col gap-3.5">
            <h3 className={heading}>PRINTABLE COUPONS</h3>
            <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
              {details.coupons.map((coupon) => (
                <PrintableCoupon key={coupon.title}>
                  <span className={tagPill}>{coupon.tag}</span>
                  <span className="font-display text-[28px] leading-[0.95] text-ink">{coupon.title}</span>
                  <p className={paragraph}>{coupon.body}</p>
                </PrintableCoupon>
              ))}
            </div>
          </section>
        )}

        {details.finePrint.length > 0 && (
          <div className="flex flex-col gap-1.5 border-t border-line-soft pt-[18px] text-xs leading-[1.6] text-muted">
            {details.finePrint.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-6 py-5">
          <p className="text-[15px] font-semibold text-ink">
            Questions? Call {BUSINESS.phone} or email {BUSINESS.email}
          </p>
          <p className="flex flex-wrap gap-3">
            <a
              href={`mailto:${BUSINESS.email}`}
              className="inline-flex min-h-11 items-center rounded border border-line px-5 py-3 text-[15px] font-semibold text-ink no-underline"
            >
              Email us
            </a>
            <ContentLink
              link={slide.primary}
              className="inline-flex min-h-11 items-center rounded bg-accent px-5 py-3 text-[15px] font-semibold text-white no-underline"
            />
          </p>
        </div>
      </div>
    </>
  );
}
