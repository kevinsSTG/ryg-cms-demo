"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { saveDraft } from "@/app/admin/actions";
import logoMark from "@/components/site/brand/logo-mark.png";
import { contentDocumentSchema, type ContentDocument } from "@/content/schema";
import { IssuesContext, MediaContext, type MediaSummary } from "./context";
import { expansionKeyForPath, fieldId, groupIssues, type Path } from "./document-edits";
import { HeroForm } from "./hero-form";
import { ExternalIcon } from "./icons";
import { PromoCarouselForm } from "./promo-carousel-form";
import { SaveStatusIndicator } from "./save-status";
import { SeasonalStripForm } from "./seasonal-strip-form";
import type { Expansion } from "./section-form";
import { TileRowForm } from "./tile-row-form";
import { useAutosave } from "./use-autosave";

// The admin's editor for the draft. It holds the whole content document,
// validates it with the content schema on every change, and autosaves it to
// the draft whenever it is valid (see use-autosave.ts).

const SECTIONS = [
  { id: "seasonal-strip", title: "Seasonal strip" },
  { id: "hero", title: "Hero" },
  { id: "promo-carousel", title: "Promo carousel" },
  { id: "tile-row", title: "Tile row" },
];

export function DraftEditor({
  initialDocument,
  savedAt,
  media,
}: {
  initialDocument: ContentDocument;
  /** When the draft was last saved, as ISO 8601. */
  savedAt: string;
  media: MediaSummary[];
}) {
  const [doc, setDoc] = useState(initialDocument);
  const validation = useMemo(() => contentDocumentSchema.safeParse(doc), [doc]);
  const issues = useMemo(() => groupIssues(validation.error?.issues ?? []), [validation]);
  /** Fields to fix, not messages: one field can break two rules. */
  const issueCount = issues.size;
  const mediaById = useMemo(() => new Map(media.map((m) => [m.id, m])), [media]);
  const autosave = useAutosave({ value: doc, valid: validation.success, savedAt, save: saveDraft });

  const [expandedKeys, setExpandedKeys] = useState<ReadonlySet<string>>(() => new Set());
  const expansion: Expansion = {
    isExpanded: (key) => expandedKeys.has(key),
    setExpanded: (key, expanded) =>
      setExpandedKeys((keys) => {
        const next = new Set(keys);
        if (expanded) next.add(key);
        else next.delete(key);
        return next;
      }),
  };

  /** Sets one section of the document. */
  const section =
    <K extends keyof ContentDocument>(key: K) =>
    (value: ContentDocument[K]) =>
      setDoc((current) => ({ ...current, [key]: value }));

  function showFirstIssue() {
    const issue = validation.error?.issues[0];
    if (!issue) return;
    const path = issue.path.filter((part) => typeof part !== "symbol");
    const key = expansionKeyForPath(doc, path);
    if (key) flushSync(() => expansion.setExpanded(key, true));
    focusField(path);
  }

  return (
    <IssuesContext value={issues}>
      <MediaContext value={mediaById}>
        <header className="sticky top-0 z-30 bg-night text-white">
          <div className="flex h-14 items-center gap-4 px-4 sm:px-6">
            <div className="flex shrink-0 items-center gap-2.5">
              <Image src={logoMark} alt="" width={26} height={26} />
              <span className="font-display text-[22px] leading-none tracking-[0.04em]">Redtail</span>
              <span className="hidden rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-white/70 uppercase sm:inline-block">
                Admin
              </span>
            </div>
            <div className="flex min-w-0 flex-1 justify-end sm:justify-center">
              <SaveStatusIndicator
                status={autosave.status}
                issueCount={issueCount}
                onShowIssue={showFirstIssue}
                onRetry={autosave.retry}
              />
            </div>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              Published page
              <ExternalIcon />
            </a>
          </div>
        </header>

        <main className="mx-auto max-w-3xl space-y-6 px-4 pt-8 pb-24 sm:px-6">
          <div className="space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">Landing page</h1>
            <p className="max-w-prose text-sm text-muted">
              You are editing the draft. Changes are saved as you type; visitors keep seeing the published page until
              the draft is published.
            </p>
            <nav aria-label="Page sections">
              <ul className="flex flex-wrap gap-2">
                {SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="inline-block rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-slate transition-colors hover:border-slate hover:text-ink"
                    >
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <SeasonalStripForm value={doc.seasonalStrip} onChange={section("seasonalStrip")} path={["seasonalStrip"]} />
          <HeroForm value={doc.hero} onChange={section("hero")} path={["hero"]} expansion={expansion} />
          <PromoCarouselForm
            value={doc.promoCarousel.slides}
            onChange={(slides) => setDoc((current) => ({ ...current, promoCarousel: { ...current.promoCarousel, slides } }))}
            path={["promoCarousel", "slides"]}
            expansion={expansion}
          />
          <TileRowForm value={doc.tileRow} onChange={section("tileRow")} path={["tileRow"]} expansion={expansion} />
        </main>
      </MediaContext>
    </IssuesContext>
  );
}

/** Scrolls to and focuses the field for `path`, or the nearest group that contains it. */
function focusField(path: Path) {
  for (let length = path.length; length > 0; length--) {
    const element = document.getElementById(fieldId(path.slice(0, length)));
    if (element) {
      element.scrollIntoView({ block: "center", behavior: "smooth" });
      element.focus({ preventScroll: true });
      return;
    }
  }
}
