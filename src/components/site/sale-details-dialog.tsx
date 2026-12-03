"use client";

import { useRef, type ReactNode } from "react";
import { secondaryButton } from "./styles";

/**
 * The button that opens sale details, and the modal dialog holding them. The
 * dialog fills the viewport and scrolls; clicking outside the panel closes it,
 * as do Escape and any `<form method="dialog">` button inside.
 */
export function SaleDetailsDialog({ label, titleId, children }: { label: string; titleId: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={secondaryButton}>
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto bg-transparent p-0 backdrop:bg-[rgba(12,13,15,0.6)]"
      >
        <div className="mx-auto my-4 w-[calc(100%-32px)] overflow-hidden rounded-2xl bg-page text-body shadow-[0_32px_80px_rgba(0,0,0,0.4)] lg:my-12 lg:w-[min(1000px,calc(100%-48px))]">
          {children}
        </div>
      </dialog>
    </>
  );
}
