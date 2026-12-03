// Class lists shared by the admin's components.

export const input =
  "block w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink shadow-xs outline-none transition-colors placeholder:text-muted/70 focus:border-slate focus:ring-3 focus:ring-slate/15 aria-invalid:border-red-600 aria-invalid:focus:ring-red-600/15 disabled:bg-page disabled:text-muted";

export const label = "text-sm font-medium text-ink";

export const errorText = "text-xs font-medium text-red-700";

export const smallButton =
  "inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white";

export const dangerButton =
  "inline-flex items-center gap-1.5 rounded-md border border-red-700 bg-red-700 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700";

export const iconButton =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-page hover:text-ink focus-visible:outline-2 focus-visible:outline-slate disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

// The legend sits on the border, so it gets none of the gap between fields.
export const group = "min-w-0 space-y-4 rounded-md border border-line-soft p-4 [&>legend]:mb-0";

export const groupLegend = "-ml-1 px-1 text-xs font-semibold tracking-wide text-slate uppercase";
