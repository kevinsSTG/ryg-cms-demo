"use client";

import { useState, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

// Shows one slide at a time. Every slide sits in the same grid cell, inactive
// ones invisible, so the carousel is always as tall as its tallest slide and
// does not jump when the slide changes. Arrows and dots appear only when there
// is more than one slide.
export function Carousel({ slides, labels }: { slides: ReactNode[]; labels: string[] }) {
  const [current, setCurrent] = useState(0);
  const count = slides.length;
  const go = (step: number) => setCurrent((i) => (i + step + count) % count);
  const multiple = count > 1;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured promotions"
      className="relative z-[2] mx-4 -mt-[72px] lg:mx-auto lg:-mt-[104px] lg:max-w-[1200px] lg:px-6"
    >
      <div className="relative">
        {multiple && (
          <>
            <SideArrow side="left" onClick={() => go(-1)} />
            <SideArrow side="right" onClick={() => go(1)} />
          </>
        )}
        <div className="grid">
          {slides.map((slide, i) => (
            <div
              key={i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}: ${labels[i]}`}
              aria-hidden={i !== current}
              inert={i !== current}
              className={`[grid-area:1/1] ${i === current ? "" : "invisible"}`}
            >
              {slide}
            </div>
          ))}
        </div>
      </div>

      {multiple && (
        <div className="flex items-center justify-center gap-3.5 pt-3.5 lg:pt-4">
          <RowArrow label="Previous promotion" onClick={() => go(-1)}>
            <ChevronLeftIcon size={16} />
          </RowArrow>
          <div role="group" aria-label="Choose promotion" className="flex gap-1.5 lg:gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Show promotion ${i + 1}`}
                aria-current={i === current ? "true" : undefined}
                onClick={() => setCurrent(i)}
                className="flex size-6 cursor-pointer items-center justify-center"
              >
                <span
                  className={`block h-[7px] rounded-full transition-[width] duration-200 lg:h-2 ${
                    i === current ? "w-5 bg-body lg:w-6" : "w-[7px] bg-dot lg:w-2"
                  }`}
                />
              </button>
            ))}
          </div>
          <RowArrow label="Next promotion" onClick={() => go(1)}>
            <ChevronRightIcon size={16} />
          </RowArrow>
        </div>
      )}
    </section>
  );
}

/** Beside the slide on wide screens, as in the design. */
function SideArrow({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={side === "left" ? "Previous promotion" : "Next promotion"}
      onClick={onClick}
      className={`absolute top-1/2 z-[2] hidden size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white text-body shadow-float xl:flex ${
        side === "left" ? "-left-16" : "-right-16"
      }`}
    >
      {side === "left" ? <ChevronLeftIcon /> : <ChevronRightIcon />}
    </button>
  );
}

/** Beside the dots on narrower screens, where there is no room at the sides. */
function RowArrow({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-body xl:hidden"
    >
      {children}
    </button>
  );
}
