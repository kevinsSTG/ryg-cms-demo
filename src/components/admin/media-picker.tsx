import Image from "next/image";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { deleteMedia } from "@/app/admin/actions";
import { ACCEPT, MAX_IMAGE_EDGE, MAX_VIDEO_BYTES, mediaKind, type MediaKind } from "@/media/limits";
import type { MediaSummary } from "@/media/summary";
import { mediaUrl } from "@/media/url";
import { useMediaLibrary } from "./context";
import { CloseIcon, PlayIcon, TrashIcon, UploadIcon } from "./icons";
import { dangerButton, iconButton, smallButton } from "./styles";
import { uploadMedia } from "./upload-media";

// Choosing media for one slot (a slide photo, a tile image, the hero
// background): a button that opens a dialog listing the media library, with
// upload and delete.

const FORMATS: Record<string, string> = {
  "image/jpeg": "JPEG",
  "image/png": "PNG",
  "image/webp": "WebP",
  "image/avif": "AVIF",
  "video/mp4": "MP4",
  "video/webm": "WebM",
};

/** "2560 × 1707 · WebP", or just the format when the size is unknown. */
export function describeMedia(media: MediaSummary): string {
  const format = FORMATS[media.contentType] ?? media.contentType;
  return media.width > 0 && media.height > 0 ? `${media.width} × ${media.height} · ${format}` : format;
}

/** A small picture of the media, filling its positioned parent. Videos show an early frame. */
export function MediaThumbnail({ media, sizes }: { media: MediaSummary; sizes: string }) {
  if (mediaKind(media.contentType) === "video") {
    return (
      <>
        <video
          src={`${mediaUrl(media.id)}#t=0.1`}
          preload="metadata"
          muted
          playsInline
          aria-hidden="true"
          className="absolute inset-0 size-full object-cover"
        />
        <span className="absolute right-1.5 bottom-1.5 inline-flex size-5 items-center justify-center rounded-full bg-night/75 text-white [&_svg]:size-2.5">
          <PlayIcon />
        </span>
      </>
    );
  }
  return <Image src={mediaUrl(media.id)} alt="" fill sizes={sizes} className="object-cover" />;
}

/** Opens the media library to choose a `kind` of media; uploading a file chooses it. */
export function ChooseMediaButton({
  kind,
  currentId,
  onChoose,
  children,
}: {
  kind: MediaKind;
  /** The media the slot shows now, marked in the library. */
  currentId: string | null;
  onChoose: (media: MediaSummary) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  return (
    <>
      <button type="button" className={smallButton} onClick={() => setOpen(true)}>
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="m-auto w-[min(760px,calc(100%-32px))] rounded-lg bg-white p-0 text-body shadow-[0_24px_60px_rgba(0,0,0,0.3)] backdrop:bg-[rgba(12,13,15,0.5)]"
      >
        {open && (
          <MediaLibraryPanel
            kind={kind}
            titleId={titleId}
            currentId={currentId}
            onChoose={(media) => {
              dialog.current?.close();
              onChoose(media);
            }}
            onCancel={() => dialog.current?.close()}
          />
        )}
      </dialog>
    </>
  );
}

function MediaLibraryPanel({
  kind,
  titleId,
  currentId,
  onChoose,
  onCancel,
}: {
  kind: MediaKind;
  titleId: string;
  currentId: string | null;
  onChoose: (media: MediaSummary) => void;
  onCancel: () => void;
}) {
  const library = useMediaLibrary();
  // Newest first.
  const items = library.items.filter((m) => mediaKind(m.contentType) === kind).toReversed();
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const noun = kind === "image" ? "image" : "video";

  async function upload(file: File) {
    if (uploading) return;
    setError(null);
    setUploading(file.name);
    try {
      const media = await uploadMedia(file, kind);
      library.add(media);
      onChoose(media);
    } catch (cause) {
      setError(`Not uploaded: ${cause instanceof Error ? cause.message : "the upload failed."}`);
    } finally {
      setUploading(null);
    }
  }

  async function remove(id: string) {
    setDeleting(id);
    setError(null);
    try {
      const result = await deleteMedia(id);
      if (result.ok) library.remove(id);
      else setError(`Not deleted: ${result.error}`);
    } catch {
      setError("Not deleted: the server could not be reached.");
    } finally {
      setDeleting(null);
      setConfirming(null);
    }
  }

  return (
    <div
      className="relative flex max-h-[min(680px,calc(100dvh-32px))] flex-col"
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) void upload(file);
      }}
    >
      <div className="flex items-start gap-3 border-b border-line-soft px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-base font-semibold text-ink">
            Choose {kind === "image" ? "an image" : "a video"}
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {kind === "image"
              ? `Or upload one: JPEG, PNG, WebP or AVIF. It is scaled down to at most ${MAX_IMAGE_EDGE} pixels and stored as WebP.`
              : `Or upload one: MP4 or WebM, up to ${Math.round(MAX_VIDEO_BYTES / (1024 * 1024))} MB. It is stored as uploaded.`}{" "}
            You can also drop a file here.
          </p>
        </div>
        <label
          className={`${smallButton} shrink-0 cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-slate ${uploading ? "pointer-events-none opacity-50" : ""}`}
        >
          <UploadIcon />
          Upload {noun}
          <input
            type="file"
            accept={ACCEPT[kind]}
            className="sr-only"
            disabled={uploading !== null}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void upload(file);
            }}
          />
        </label>
        <button type="button" className={iconButton} aria-label="Close" title="Close" onClick={onCancel}>
          <CloseIcon />
        </button>
      </div>

      {(uploading || error) && (
        <div className="border-b border-line-soft px-5 py-2.5 text-sm">
          {uploading ? (
            <p role="status" className="flex items-center gap-2 text-slate">
              <span className="size-3 animate-spin rounded-full border-2 border-line border-t-slate" aria-hidden="true" />
              Uploading {uploading}…
            </p>
          ) : (
            <p role="alert" className="font-medium text-red-700">
              {error}
            </p>
          )}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">No {noun}s yet. Upload one.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {items.map((media) => {
              const current = media.id === currentId;
              const deletable = !media.seed && !library.inUse.has(media.id);
              return (
                <li key={media.id} className="relative min-w-0">
                  <button
                    type="button"
                    onClick={() => onChoose(media)}
                    aria-current={current || undefined}
                    className="group block w-full rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate"
                  >
                    <span
                      className={`relative block aspect-[4/3] overflow-hidden rounded-md bg-page ${current ? "ring-2 ring-slate" : "ring-1 ring-line-soft group-hover:ring-slate/60"}`}
                    >
                      <MediaThumbnail media={media} sizes="180px" />
                      {current && (
                        <span className="absolute top-1.5 left-1.5 rounded bg-night/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Current
                        </span>
                      )}
                    </span>
                    <span className="mt-1.5 block truncate text-xs font-medium text-ink">{media.name}</span>
                    <span className="block text-[11px] text-muted tabular-nums">{describeMedia(media)}</span>
                  </button>
                  {deletable && confirming !== media.id && (
                    <button
                      type="button"
                      className="absolute top-1.5 right-1.5 inline-flex size-7 items-center justify-center rounded-md bg-white/90 text-muted shadow-xs transition-colors hover:text-red-700 focus-visible:outline-2 focus-visible:outline-slate"
                      aria-label={`Delete ${media.name}`}
                      title="Delete"
                      onClick={() => setConfirming(media.id)}
                    >
                      <TrashIcon />
                    </button>
                  )}
                  {confirming === media.id && (
                    <div className="absolute inset-x-0 top-0 flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-md bg-white/95 p-2 text-center ring-1 ring-red-300">
                      <p className="text-xs font-medium text-ink">Delete this {noun}?</p>
                      <div className="flex gap-1.5">
                        <button type="button" className={smallButton} autoFocus onClick={() => setConfirming(null)}>
                          Cancel
                        </button>
                        <button
                          type="button"
                          className={dangerButton}
                          disabled={deleting !== null}
                          onClick={() => void remove(media.id)}
                        >
                          {deleting === media.id ? "Deleting…" : "Delete"}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="border-t border-line-soft bg-page px-5 py-2.5 text-xs text-muted">
        Media the draft or the published page uses, and the seed content’s media, cannot be deleted.
      </p>

      {dragging && (
        <div className="pointer-events-none absolute inset-2 flex items-center justify-center rounded-lg border-2 border-dashed border-slate bg-white/85 text-sm font-semibold text-ink">
          Drop to upload this {noun}
        </div>
      )}
    </div>
  );
}
