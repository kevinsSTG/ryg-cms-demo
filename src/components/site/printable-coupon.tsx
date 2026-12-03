"use client";

import { useRef, type ReactNode } from "react";
import { PrinterIcon } from "./icons";

/** A coupon with a button that prints just this coupon (see globals.css). */
export function PrintableCoupon({ children }: { children: ReactNode }) {
  const coupon = useRef<HTMLDivElement>(null);

  const print = () => {
    const element = coupon.current;
    if (!element) return;
    element.setAttribute("data-print-target", "");
    const done = () => {
      element.removeAttribute("data-print-target");
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  };

  return (
    <div ref={coupon} className="flex flex-col gap-2 rounded-xl border-2 border-dashed border-[#9AA1A8] bg-white p-[22px]">
      {children}
      <button
        type="button"
        onClick={print}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 self-start rounded border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink"
      >
        <PrinterIcon size={16} />
        Print this coupon
      </button>
    </div>
  );
}
