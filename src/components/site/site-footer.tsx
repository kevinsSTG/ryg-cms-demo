import Image from "next/image";
import logo from "./brand/logo.png";
import { BUSINESS, FOOTER_LINKS } from "./business";

export function SiteFooter() {
  return (
    <footer className="bg-night text-[#D5D2CD]">
      <div className="flex flex-col gap-5 px-5 pb-7 pt-9 lg:mx-auto lg:max-w-[1240px] lg:gap-6 lg:px-6 lg:pt-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          <Image src={logo} alt={BUSINESS.name} className="h-[52px] w-auto self-start lg:h-[60px] lg:self-auto" />
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-4 text-[15px] lg:flex lg:flex-wrap lg:gap-x-6 lg:text-sm">
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                {...(link.newTab ? { target: "_blank", rel: "noopener" } : {})}
                className="py-2.5 text-white no-underline"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
        <p className="border-t border-[#33373C] pt-4 text-xs leading-[1.6] text-[#A9A6A1] lg:pt-[18px] lg:leading-normal">
          © {BUSINESS.legalName} · {BUSINESS.street}, {BUSINESS.locality} · {BUSINESS.phone}
        </p>
      </div>
    </footer>
  );
}
