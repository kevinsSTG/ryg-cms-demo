import type { ComponentProps, ComponentType, ReactNode } from "react";
import { BUSINESS } from "./business";
import { ClockIcon, MailIcon, PhoneIcon, PinIcon, StarOutlineIcon } from "./icons";

// Contact facts near the bottom of the page. Fixed in code. Phones get cards
// with a heading and an explicit link line; desktop gets a plain row.
export function VisitStrip() {
  return (
    <section
      aria-labelledby="visit-heading"
      className="border-t border-line-soft bg-page px-4 pb-14 pt-12 lg:bg-white lg:px-0 lg:py-0"
    >
      <h2 id="visit-heading" className="mb-5 font-display text-[42px] leading-none text-ink lg:sr-only">
        VISIT REDTAIL
      </h2>
      <div className="flex flex-col gap-3.5 lg:mx-auto lg:grid lg:max-w-[1240px] lg:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] lg:gap-7 lg:px-6 lg:py-14">
        <VisitItem icon={PinIcon} title="Visit us">
          <VisitText>
            <span className="lg:block">
              {BUSINESS.street}
              <span className="lg:hidden">,</span>
            </span>{" "}
            {BUSINESS.locality}
          </VisitText>
          <VisitLink href={BUSINESS.directionsHref} newTab>
            Get directions
          </VisitLink>
        </VisitItem>

        <VisitItem icon={ClockIcon} title="Hours">
          <VisitText>Dawn until 10pm daily</VisitText>
        </VisitItem>

        <VisitItem icon={PhoneIcon} title="Call">
          <a href={BUSINESS.phoneHref} className="text-sm leading-[1.45] text-body-2 no-underline lg:text-[15px] lg:leading-normal lg:text-icon">
            {BUSINESS.phone}
          </a>
          <VisitLink href={BUSINESS.phoneHref} className="lg:hidden">
            Call now
          </VisitLink>
        </VisitItem>

        <VisitItem icon={MailIcon} title="Email">
          <a href={`mailto:${BUSINESS.email}`} className="text-sm leading-[1.45] text-body-2 no-underline lg:text-[15px] lg:leading-normal lg:text-link lg:hover:text-link-hover">
            {BUSINESS.email}
          </a>
          <VisitLink href={`mailto:${BUSINESS.email}`} className="lg:hidden">
            Send an email
          </VisitLink>
        </VisitItem>

        <VisitItem icon={StarOutlineIcon} title="Reviews">
          <VisitText className="lg:hidden">See what golfers say about Redtail.</VisitText>
          <VisitLink href={BUSINESS.reviewsHref} className="lg:text-[15px] lg:font-normal">
            Read our Google reviews
          </VisitLink>
        </VisitItem>
      </div>
    </section>
  );
}

function VisitItem({
  icon: Icon,
  title,
  children,
}: {
  icon: ComponentType<ComponentProps<"svg"> & { size?: number }>;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3.5 rounded-[14px] border border-line-soft bg-white p-4 lg:gap-3 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tag text-link lg:size-auto lg:rounded-none lg:bg-transparent lg:text-icon"
      >
        <Icon className="size-[18px] lg:size-5" />
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="font-display text-2xl uppercase leading-none text-ink lg:font-sans lg:text-base lg:font-semibold lg:normal-case lg:leading-normal lg:text-body">
          {title}
        </h3>
        {children}
      </div>
    </div>
  );
}

function VisitText({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <p className={`text-sm leading-[1.45] text-body-2 lg:text-[15px] lg:leading-normal lg:text-muted-2 ${className}`}>
      {children}
    </p>
  );
}

function VisitLink({
  href,
  newTab = false,
  className = "",
  children,
}: {
  href: string;
  newTab?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      {...(newTab ? { target: "_blank", rel: "noopener" } : {})}
      className={`self-start py-1 text-sm font-semibold text-link no-underline hover:text-link-hover lg:py-0 ${className}`}
    >
      {children}
      <span aria-hidden="true" className="lg:hidden">
        {" "}
        →
      </span>
    </a>
  );
}
