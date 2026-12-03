"use client";

import { useRef, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

/** A heading with arrow buttons above a horizontally scrolling, snapping track. */
export function ScrollRow({ heading, label, children }: { heading: ReactNode; label: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);

  const step = (direction: number) => {
    const element = track.current;
    if (!element) return;
    const first = element.firstElementChild;
    const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
    const amount = first ? first.getBoundingClientRect().width + gap : element.clientWidth * 0.8;
    element.scrollBy({ left: direction * amount, behavior: "smooth" });
  };

  const arrow =
    "flex size-11 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-body transition duration-200 hover:scale-[1.08] hover:bg-page focus-visible:scale-[1.08] lg:size-12";

  return (
    <>
      <div className="flex items-end justify-between gap-4 px-5 lg:px-0">
        {heading}
        <div className="flex gap-2">
          <button type="button" aria-label={`Previous ${label}`} onClick={() => step(-1)} className={arrow}>
            <ChevronLeftIcon className="size-4 lg:size-[18px]" />
          </button>
          <button type="button" aria-label={`Next ${label}`} onClick={() => step(1)} className={arrow}>
            <ChevronRightIcon className="size-4 lg:size-[18px]" />
          </button>
        </div>
      </div>
      <div
        ref={track}
        className="no-scrollbar flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto scroll-smooth px-5 pb-1 lg:scroll-px-0 lg:gap-5 lg:px-0"
      >
        {children}
      </div>
    </>
  );
}
