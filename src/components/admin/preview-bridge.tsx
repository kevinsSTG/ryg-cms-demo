"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useEffectEvent, useSyncExternalStore } from "react";
import {
  DRAFT_CHANNEL,
  isDraftSavedMessage,
  isPreviewDateMessage,
  previewUrl,
  sameMoment,
  savedLater,
  type PreviewRenderedMessage,
} from "./preview-messages";
import { formatAdminTime } from "./time";

// Runs inside the preview page. It keeps the preview in step with the draft
// and the preview date without reloading it, so scroll position and the
// carousel's current slide survive each autosave, and it keeps clicks on the
// page's links from navigating the preview away.

export function PreviewBridge({
  draftSavedAt,
  previewDate,
}: {
  draftSavedAt: string;
  /** The preview date this page was rendered for, as ISO 8601, or null for now. */
  previewDate: string | null;
}) {
  const router = useRouter();
  const framed = useSyncExternalStore(noSubscription, isFramed, () => true);

  // Re-render from the server when the editor saves a newer draft. Server
  // components re-render; client state and scroll position are kept.
  const onDraftSaved = useEffectEvent((savedAt: string) => {
    if (savedLater(savedAt, draftSavedAt)) startTransition(() => router.refresh());
  });
  useEffect(() => {
    const channel = new BroadcastChannel(DRAFT_CHANNEL);
    channel.onmessage = (event) => {
      if (isDraftSavedMessage(event.data)) onDraftSaved(event.data.savedAt);
    };
    return () => channel.close();
  }, []);

  // Move to another preview date when the editor around this iframe says so.
  // Only the URL's search param changes, so this is a soft navigation that
  // keeps client state and, with scroll: false, the scroll position.
  const onPreviewDate = useEffectEvent((at: string | null) => {
    if (!sameMoment(at, previewDate)) startTransition(() => router.replace(previewUrl(at), { scroll: false }));
  });
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (isPreviewDateMessage(event.data)) onPreviewDate(event.data.at);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Tell the editor around this iframe which draft, at which moment, is showing.
  useEffect(() => {
    if (!isFramed()) return;
    const message: PreviewRenderedMessage = { type: "preview-rendered", draftSavedAt, previewDate };
    window.parent.postMessage(message, window.location.origin);
  }, [draftSavedAt, previewDate]);

  // Links open in a new tab, so the preview stays on the draft. Links within
  // the page (#…), and links that already open a new tab, behave as usual.
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.getAttribute("href")?.startsWith("#") || anchor.target === "_blank") return;
      if (!/^https?:$/.test(anchor.protocol)) return; // mailto: and tel: hand off to an app
      event.preventDefault(); // next/link skips navigation when the click was prevented
      window.open(anchor.href, "_blank", "noopener");
    }
    // Capture on window runs before React and next/link see the click.
    window.addEventListener("click", onClick, { capture: true });
    return () => window.removeEventListener("click", onClick, { capture: true });
  }, []);

  if (framed) return null;
  return (
    <div className="pointer-events-none fixed bottom-4 left-4 z-[100] rounded-full bg-night/90 px-3.5 py-2 text-xs font-medium text-white shadow-float">
      Preview of the draft{previewDate && ` as of ${formatAdminTime(previewDate)}`} · visitors do not see this page
    </div>
  );
}

function isFramed() {
  return window.parent !== window;
}

function noSubscription() {
  return () => {};
}
