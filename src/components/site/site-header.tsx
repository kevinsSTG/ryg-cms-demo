"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import logoMark from "./brand/logo-mark.png";
import { MAIN_MENU } from "./business";
import { MenuCloseIcon, MenuIcon, StarIcon } from "./icons";

// The top bar laid over the hero, and the slide-out menu. Fixed in code.
// Stacking: menu button (32) above the menu panel (31) above the wordmark (30),
// so on phones the open panel covers the centred wordmark as in the design.
export function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header>
      <div className="absolute inset-x-0 top-0 flex flex-col items-center pt-3.5 lg:inset-x-6 lg:mx-auto lg:grid lg:h-[108px] lg:max-w-[1200px] lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-center lg:px-8 lg:pt-0">
        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="main-menu"
          onClick={() => setOpen((value) => !value)}
          className="glass-dark absolute left-4 top-3.5 z-[32] flex size-11 cursor-pointer items-center justify-center rounded-full text-white lg:static lg:size-12 lg:justify-self-start"
        >
          {open ? (
            <MenuCloseIcon size={14} className="lg:size-4" />
          ) : (
            <MenuIcon size={18} className="lg:h-3.5 lg:w-5" />
          )}
        </button>

        <Link href="/" aria-label="Redtail Golf Center home" className="relative z-30 flex items-center gap-2 text-white no-underline lg:gap-3">
          <Image src={logoMark} alt="" className="h-9 w-auto lg:h-[52px]" loading="eager" />
          <span className="text-2xl font-semibold leading-none tracking-[-0.045em] lg:text-[32px]">RedTail</span>
        </Link>

        <span className="relative z-30 mt-2.5 inline-flex items-center gap-1.5 text-[10px] font-medium tracking-[0.12em] text-white lg:mt-0 lg:gap-2 lg:justify-self-end lg:text-[11px]">
          <StarIcon size={10} className="lg:size-3" />
          GOLF DIGEST BEST CLUBFITTERS
        </span>
      </div>

      {open && (
        <nav
          id="main-menu"
          aria-label="Main"
          onClick={(event) => (event.target as HTMLElement).closest("a") && setOpen(false)}
          className="absolute left-0 top-0 z-[31] flex min-h-[700px] w-60 animate-menu-in flex-col bg-[rgba(16,18,20,0.96)] px-6 pb-6 pt-24 shadow-[16px_0_40px_rgba(0,0,0,0.3)] lg:min-h-[clamp(640px,calc(100svh_-_var(--strip-h,0px)),960px)] lg:w-[260px] lg:px-7 lg:pb-7 lg:pt-[120px]"
        >
          <ul>
            {MAIN_MENU.map((item) => (
              <li key={item.label} className={item.children ? "border-b border-white/10" : undefined}>
                <a
                  href={item.href}
                  className={`flex min-h-10 items-center font-display text-xl tracking-[0.05em] text-white no-underline hover:text-[#F2A49B] lg:text-lg ${item.children ? "" : "border-b border-white/10"}`}
                >
                  {item.label}
                </a>
                {item.children && (
                  <ul>
                    {item.children.map((child) => (
                      <li key={child.label}>
                        <a
                          href={child.href}
                          className="flex min-h-[34px] items-center pl-3 text-[13px] font-medium text-[#D5D8DB] no-underline hover:text-[#F2A49B] lg:min-h-8 lg:text-xs"
                        >
                          {child.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
