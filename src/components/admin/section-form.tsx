import type { ReactNode } from "react";
import { PlusIcon } from "./icons";
import { smallButton } from "./styles";

// Layout shared by the forms for each page section.

/** Which items in the sortable lists are open, keyed by `expansionKey`. */
export type Expansion = {
  isExpanded: (key: string) => boolean;
  setExpanded: (key: string, expanded: boolean) => void;
};

/** One section of the landing page, as a panel in the admin. */
export function SectionForm({
  id,
  title,
  description,
  aside,
  children,
}: {
  id: string;
  title: string;
  description: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-20 rounded-lg border border-line-soft bg-white shadow-xs"
    >
      <header className="flex items-start justify-between gap-4 border-b border-line-soft px-4 py-4 sm:px-5">
        <div>
          <h2 id={`${id}-title`} className="text-base font-semibold text-ink">
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-muted">{description}</p>
        </div>
        {aside && <div className="pt-0.5">{aside}</div>}
      </header>
      <div className="space-y-5 px-4 py-5 sm:px-5">{children}</div>
    </section>
  );
}

/** The heading above a sortable list, with its item count. */
export function ListHeading({ title, count, max, hint }: { title: string; count: number; max: number; hint: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <span className="text-xs text-muted tabular-nums">
          {count} of up to {max}
        </span>
      </div>
      <p className="mt-0.5 text-xs text-muted">{hint}</p>
    </div>
  );
}

export function AddButton({ children, disabled, onClick }: { children: ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" className={smallButton} disabled={disabled} onClick={onClick}>
      <PlusIcon />
      {children}
    </button>
  );
}
