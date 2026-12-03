"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { demoReset, publishDraft, revertDraft, saveDraft, type PublishedSummary } from "@/app/admin/actions";
import logoMark from "@/components/site/brand/logo-mark.png";
import { usedMediaIds } from "@/content/media-use";
import { contentDocumentSchema, type ContentDocument } from "@/content/schema";
import { IssuesContext, MediaContext, PreviewMomentContext, type MediaLibrary, type MediaSummary } from "./context";
import { expansionKeyForPath, fieldId, groupIssues, type Path } from "./document-edits";
import { HeroForm } from "./hero-form";
import { ExternalIcon } from "./icons";
import { PreviewPane } from "./preview-pane";
import { PromoCarouselForm } from "./promo-carousel-form";
import { describePublished, PublishControls, type Busy, type Notice } from "./publish-controls";
import { SaveStatusIndicator } from "./save-status";
import { SeasonalStripForm } from "./seasonal-strip-form";
import type { Expansion } from "./section-form";
import { TileRowForm } from "./tile-row-form";
import { formatFullAdminTime } from "./time";
import { useAutosave } from "./use-autosave";

// The admin's editor for the draft. It holds the whole content document,
// validates it with the content schema on every change, and autosaves it to
// the draft whenever it is valid (see use-autosave.ts). Beside it, the
// preview shows the stored draft at the preview date and follows each save.
// Publish, Revert and demo reset sit in the header.

const SECTIONS = [
  { id: "seasonal-strip", title: "Seasonal strip" },
  { id: "hero", title: "Hero" },
  { id: "promo-carousel", title: "Promo carousel" },
  { id: "tile-row", title: "Tile row" },
];

/** How long a confirmation such as "Published as version 6" stays in the header. */
const NOTICE_MS = 6000;

/** How often item states shown for "now" are brought up to date. */
const CLOCK_TICK_MS = 30_000;

export function DraftEditor({
  initialDocument,
  savedAt,
  published: initialPublished,
  unpublishedChanges: initialUnpublishedChanges,
  media: initialMedia,
  renderedAt,
}: {
  initialDocument: ContentDocument;
  /** When the draft was last saved, as ISO 8601. */
  savedAt: string;
  /** The newest published version: what visitors see. */
  published: PublishedSummary;
  /** Whether the stored draft differs from the newest published version. */
  unpublishedChanges: boolean;
  media: MediaSummary[];
  /** When the server rendered the page, as ISO 8601: "now" until the clock first ticks. */
  renderedAt: string;
}) {
  const [doc, setDoc] = useState(initialDocument);
  const validation = useMemo(() => contentDocumentSchema.safeParse(doc), [doc]);
  const issues = useMemo(() => groupIssues(validation.error?.issues ?? []), [validation]);
  /** Fields to fix, not messages: one field can break two rules. */
  const issueCount = issues.size;

  const [mediaItems, setMediaItems] = useState(initialMedia);
  const inUse = useMemo(() => usedMediaIds(doc), [doc]);
  const mediaLibrary = useMemo<MediaLibrary>(
    () => ({
      byId: new Map(mediaItems.map((m) => [m.id, m])),
      items: mediaItems,
      inUse,
      add: (media) => setMediaItems((items) => [...items.filter((m) => m.id !== media.id), media]),
      remove: (id) => setMediaItems((items) => items.filter((m) => m.id !== id)),
    }),
    [mediaItems, inUse],
  );

  // The preview date: null shows the page as it is now. Item states in the
  // editor follow it; for now, they follow a clock that ticks.
  const [previewDate, setPreviewDate] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date(renderedAt));
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), CLOCK_TICK_MS);
    return () => clearInterval(timer);
  }, []);
  const moment = useMemo(
    () => (previewDate === null ? { at: now, chosen: false } : { at: new Date(previewDate), chosen: true }),
    [previewDate, now],
  );

  const [published, setPublished] = useState(initialPublished);
  /** Whether the stored draft differs from the newest published version, as of the last answer from the server. */
  const [unpublishedChanges, setUnpublishedChanges] = useState(initialUnpublishedChanges);
  const [busy, setBusy] = useState<Busy | null>(null);
  /** Revert and demo reset replace the draft: the form waits for them. */
  const replacingDraft = busy === "reverting" || busy === "resetting";
  const [notice, setNotice] = useState<Notice | null>(null);
  // On narrow screens the editor and the preview take turns.
  const [view, setView] = useState<"edit" | "preview">("edit");

  const autosave = useAutosave({
    value: doc,
    valid: validation.success,
    savedAt,
    save: saveDraft,
    onSaved: (result) => setUnpublishedChanges(result.unpublishedChanges),
    // A save waiting to be sent would overwrite the draft a revert or demo reset puts in place.
    paused: replacingDraft,
  });

  useEffect(() => {
    if (notice?.kind !== "done") return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  // Publishing sends no document: it publishes the draft as stored, so it is
  // only offered once the stored draft is everything the editor sees.
  const publishBlockedBy =
    autosave.status.kind === "invalid"
      ? "Fix the fields that need it before publishing"
      : autosave.status.kind !== "saved"
        ? "Wait until the draft is saved"
        : !unpublishedChanges
          ? "The draft has no changes to publish"
          : null;

  async function publish() {
    if (busy || publishBlockedBy) return;
    setBusy("publishing");
    setNotice(null);
    try {
      const result = await publishDraft();
      if (result.ok) {
        setPublished(result.published);
        setUnpublishedChanges(false);
        setNotice({ kind: "done", text: `Published as version ${result.published.id}` });
      } else {
        setNotice({ kind: "error", text: `Not published: ${result.error}` });
      }
    } catch {
      setNotice({ kind: "error", text: "Not published: the server could not be reached." });
    } finally {
      setBusy(null);
    }
  }

  async function revert() {
    if (busy) return;
    setBusy("reverting");
    setNotice(null);
    try {
      const result = await revertDraft();
      if (result.ok) {
        setDoc(result.document);
        autosave.reset(result.document, result.savedAt);
        setPublished(result.published);
        setUnpublishedChanges(false);
        setNotice({ kind: "done", text: `Draft reverted to version ${result.published.id}` });
      } else {
        setNotice({ kind: "error", text: `Not reverted: ${result.error}` });
      }
    } catch {
      setNotice({ kind: "error", text: "Not reverted: the server could not be reached." });
    } finally {
      setBusy(null);
    }
  }

  async function runDemoReset() {
    if (busy) return;
    setBusy("resetting");
    setNotice(null);
    try {
      const result = await demoReset();
      if (result.ok) {
        setDoc(result.document);
        autosave.reset(result.document, result.savedAt);
        setPublished(result.published);
        setUnpublishedChanges(false);
        const removed = new Set(result.removedMediaIds);
        setMediaItems((items) => items.filter((m) => !removed.has(m.id)));
        setNotice({ kind: "done", text: `Demo reset: the seed content is published as version ${result.published.id}` });
      } else {
        setNotice({ kind: "error", text: `Not reset: ${result.error}` });
      }
    } catch {
      setNotice({ kind: "error", text: "Not reset: the server could not be reached." });
    } finally {
      setBusy(null);
    }
  }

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

  const tab = "h-7 rounded px-3 text-sm font-medium text-white/70 transition-colors hover:text-white aria-pressed:bg-white/15 aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-white";

  return (
    <IssuesContext value={issues}>
      <MediaContext value={mediaLibrary}>
        <PreviewMomentContext value={moment}>
          {/* The header is one 56px row from 1024px; below that, a second 48px row, after a 1px rule, holds the view switch and Publish. */}
          <div className="[--admin-header:105px] lg:[--admin-header:56px]">
            <header className="sticky top-0 z-30 bg-night text-white">
              <div className="flex flex-wrap items-center gap-x-4 px-4 sm:px-6">
                <div className="order-1 flex h-14 shrink-0 items-center gap-2.5">
                  <Image src={logoMark} alt="" width={26} height={26} />
                  <span className="font-display text-[22px] leading-none tracking-[0.04em]">Redtail</span>
                  <span className="hidden rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-white/70 uppercase sm:inline-block">
                    Admin
                  </span>
                </div>
                <div className="order-2 flex min-w-0 flex-1 justify-end sm:justify-center">
                  <SaveStatusIndicator
                    status={autosave.status}
                    issueCount={issueCount}
                    onShowIssue={() => {
                      // The field must be on screen before it can be focused.
                      flushSync(() => setView("edit"));
                      showFirstIssue();
                    }}
                    onRetry={autosave.retry}
                  />
                </div>
                <a
                  href="/"
                  target="_blank"
                  rel="noreferrer"
                  className="order-3 hidden shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white sm:inline-flex lg:order-5"
                >
                  Published page
                  <ExternalIcon />
                </a>
                <div aria-hidden="true" className="order-4 h-px basis-full bg-white/10 lg:hidden" />
                <div role="group" aria-label="Show" className="order-5 my-2 flex shrink-0 rounded-md bg-white/5 p-0.5 lg:hidden">
                  <button type="button" className={tab} aria-pressed={view === "edit"} onClick={() => setView("edit")}>
                    Edit
                  </button>
                  <button type="button" className={tab} aria-pressed={view === "preview"} onClick={() => setView("preview")}>
                    Preview
                  </button>
                </div>
                <PublishControls
                  className="order-6 my-2 ml-auto lg:order-4 lg:my-0 lg:ml-0"
                  published={published}
                  pendingChanges={unpublishedChanges || autosave.unsaved}
                  publishBlockedBy={publishBlockedBy}
                  uploadCount={mediaItems.filter((m) => !m.seed).length}
                  busy={busy}
                  notice={notice}
                  onPublish={publish}
                  onRevert={revert}
                  onDemoReset={runDemoReset}
                />
              </div>
            </header>

            <div className="lg:flex lg:items-start">
              <main
                inert={replacingDraft}
                className={`${view === "edit" ? "block" : "hidden"} lg:block lg:w-[clamp(440px,40vw,640px)] lg:shrink-0 lg:border-r lg:border-line-soft`}
              >
                <div className="mx-auto max-w-3xl space-y-6 px-4 pt-8 pb-24 sm:px-6">
                  <div className="space-y-3">
                    <h1 className="text-2xl font-semibold tracking-tight text-ink">Landing page</h1>
                    <p className="max-w-prose text-sm text-muted">
                      You are editing the draft. Changes are saved as you type and shown in the preview; visitors keep
                      seeing the published page until the draft is published. Visitors see {describePublished(published)}.
                    </p>
                    {previewDate !== null && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-600/20 ring-inset">
                        <p className="min-w-0 flex-1">
                          Item states are shown for the preview date, {formatFullAdminTime(previewDate)}.
                        </p>
                        <button
                          type="button"
                          className="rounded px-1.5 py-0.5 text-sm font-semibold underline underline-offset-2 hover:bg-amber-100"
                          onClick={() => setPreviewDate(null)}
                        >
                          Back to now
                        </button>
                      </div>
                    )}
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
                    onChange={(slides) =>
                      setDoc((current) => ({ ...current, promoCarousel: { ...current.promoCarousel, slides } }))
                    }
                    path={["promoCarousel", "slides"]}
                    expansion={expansion}
                  />
                  <TileRowForm value={doc.tileRow} onChange={section("tileRow")} path={["tileRow"]} expansion={expansion} />
                </div>
              </main>

              <PreviewPane
                draftSavedAt={autosave.savedAt.toISOString()}
                previewDate={previewDate}
                onPreviewDateChange={setPreviewDate}
                className={`${view === "preview" ? "flex" : "hidden"} sticky top-(--admin-header) h-[calc(100dvh-var(--admin-header))] lg:flex lg:min-w-0 lg:flex-1`}
              />
            </div>
          </div>
        </PreviewMomentContext>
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
