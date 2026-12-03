import { createContext, use } from "react";
import type { MediaSummary } from "@/media/summary";
import { countIssuesWithin, pathKey, type IssueMap, type Path } from "./document-edits";

// What every field needs without passing it down each form: the validation
// issues of the whole draft, the media library, and the moment item states
// are shown for.

export const IssuesContext = createContext<IssueMap>(new Map());

/** The first validation message for the value at `path`, if any. */
export function useIssue(path: Path): string | undefined {
  return use(IssuesContext).get(pathKey(path))?.[0];
}

/** How many validation messages sit at `path` or inside it. */
export function useIssueCount(path: Path): number {
  return countIssuesWithin(use(IssuesContext), path);
}

export type { MediaSummary };

/** Every media file the admin knows, and what the editor's draft uses. */
export type MediaLibrary = {
  byId: ReadonlyMap<string, MediaSummary>;
  /** Oldest first, as uploaded. */
  items: readonly MediaSummary[];
  /** Media ids the draft in the editor uses, saved or not. */
  inUse: ReadonlySet<string>;
  /** Adds a file that was just uploaded. */
  add: (media: MediaSummary) => void;
  /** Forgets a file that was just deleted. */
  remove: (id: string) => void;
};

export const MediaContext = createContext<MediaLibrary>({
  byId: new Map(),
  items: [],
  inUse: new Set(),
  add: () => {},
  remove: () => {},
});

export function useMediaLibrary(): MediaLibrary {
  return use(MediaContext);
}

export function useMedia(id: string): MediaSummary | undefined {
  return use(MediaContext).byId.get(id);
}

/**
 * The moment item states are shown for: the preview date when the editor
 * chose one, otherwise now (updated every so often).
 */
export type PreviewMoment = { at: Date; chosen: boolean };

export const PreviewMomentContext = createContext<PreviewMoment>({ at: new Date(0), chosen: false });

export function usePreviewMoment(): PreviewMoment {
  return use(PreviewMomentContext);
}
