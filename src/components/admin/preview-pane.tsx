import { useEffect, useEffectEvent, useRef, useState } from "react";
import { DEVICES, FRAME_GUTTER, fitDevice, type DeviceId } from "./devices";
import { ExternalIcon } from "./icons";
import {
  DRAFT_CHANNEL,
  isPreviewRenderedMessage,
  savedLater,
  type DraftSavedMessage,
} from "./preview-messages";

const PREVIEW_URL = "/admin/preview";

/**
 * The preview: the real landing page rendered from the draft in an iframe at
 * the chosen device width, re-rendered each time a save lands.
 */
export function PreviewPane({
  draftSavedAt,
  className = "",
}: {
  /** When the stored draft was saved, as ISO 8601: the draft the preview should show. */
  draftSavedAt: string;
  className?: string;
}) {
  const [deviceId, setDeviceId] = useState<DeviceId>("desktop");
  const device = DEVICES.find((d) => d.id === deviceId) ?? DEVICES[2];

  const pane = useRef<HTMLDivElement>(null);
  const [paneSize, setPaneSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = pane.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setPaneSize({ width: entry.contentRect.width, height: entry.contentRect.height }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const fit = fitDevice(device.width, paneSize);

  // Announce each newly saved draft to every open preview.
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    const opened = new BroadcastChannel(DRAFT_CHANNEL);
    channel.current = opened;
    return () => {
      opened.close();
      channel.current = null;
    };
  }, []);
  const announce = useEffectEvent(() => {
    const message: DraftSavedMessage = { type: "draft-saved", savedAt: draftSavedAt };
    channel.current?.postMessage(message);
  });
  useEffect(() => announce(), [draftSavedAt]);

  // The iframe reports which draft it shows. One that loaded an older draft,
  // because a save landed while it was loading, is told again.
  const frame = useRef<HTMLIFrameElement>(null);
  const [renderedAt, setRenderedAt] = useState<string | null>(null);
  const onRendered = useEffectEvent((rendered: string) => {
    setRenderedAt(rendered);
    if (savedLater(draftSavedAt, rendered)) announce();
  });
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (isPreviewRenderedMessage(event.data)) onRendered(event.data.draftSavedAt);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  const updating = renderedAt === null || savedLater(draftSavedAt, renderedAt);

  return (
    <section aria-label="Preview" className={`flex-col bg-[#dfe4e9] ${className}`}>
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-white px-4">
        <h2 className="text-sm font-semibold text-ink">Preview</h2>
        {/* The preview date (build step 5) goes here; until then the preview shows the draft as of now. */}
        <span role="status" className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
          {updating ? (
            <>
              <span className="size-2.5 shrink-0 animate-spin rounded-full border-[1.5px] border-line border-t-slate" aria-hidden="true" />
              <span className="truncate">{renderedAt === null ? "Loading…" : "Updating…"}</span>
            </>
          ) : (
            <span className="hidden truncate sm:inline">Draft, as of now</span>
          )}
        </span>
        <div className="ml-auto flex items-center gap-3">
          <div role="group" aria-label="Device width" className="flex rounded-md bg-page p-0.5">
            {DEVICES.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={d.id === deviceId}
                title={`${d.label}, ${d.width} px wide`}
                onClick={() => setDeviceId(d.id)}
                className="rounded px-2.5 py-1 text-xs font-medium text-slate transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-slate aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-xs"
              >
                {d.label}
              </button>
            ))}
          </div>
          <span className="hidden text-xs whitespace-nowrap text-muted tabular-nums xl:inline">
            {device.width} px{fit.scale < 1 && ` · ${Math.round(fit.scale * 100)}%`}
          </span>
          <a
            href={PREVIEW_URL}
            target="_blank"
            rel="noreferrer"
            title="Open the preview in a new tab"
            aria-label="Open the preview in a new tab"
            className="inline-flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-page hover:text-ink focus-visible:outline-2 focus-visible:outline-slate"
          >
            <ExternalIcon />
          </a>
        </div>
      </div>
      <div ref={pane} className="relative min-h-0 flex-1 overflow-hidden">
        {/* Sized to the frame as it looks once scaled, so it centres correctly. */}
        <div
          className="absolute left-1/2 -translate-x-1/2 overflow-hidden rounded-md bg-white shadow-[0_8px_28px_rgba(10,20,12,0.18)]"
          style={{ top: FRAME_GUTTER, width: fit.width * fit.scale, height: fit.height * fit.scale }}
        >
          <iframe
            ref={frame}
            src={PREVIEW_URL}
            title="Preview of the draft"
            className="block origin-top-left border-0"
            style={{ width: fit.width, height: fit.height, transform: `scale(${fit.scale})` }}
          />
        </div>
      </div>
    </section>
  );
}
