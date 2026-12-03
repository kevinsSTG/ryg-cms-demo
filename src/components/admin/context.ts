import { createContext, use } from "react";
import { countIssuesWithin, pathKey, type IssueMap, type Path } from "./document-edits";

// What every field needs without passing it down each form: the validation
// issues of the whole draft, and what the media table knows about each image.

export const IssuesContext = createContext<IssueMap>(new Map());

/** The first validation message for the value at `path`, if any. */
export function useIssue(path: Path): string | undefined {
  return use(IssuesContext).get(pathKey(path))?.[0];
}

/** How many validation messages sit at `path` or inside it. */
export function useIssueCount(path: Path): number {
  return countIssuesWithin(use(IssuesContext), path);
}

/** The parts of a media row the admin shows. */
export type MediaSummary = { id: string; name: string; width: number; height: number; contentType: string };

export const MediaContext = createContext<ReadonlyMap<string, MediaSummary>>(new Map());

export function useMedia(id: string): MediaSummary | undefined {
  return use(MediaContext).get(id);
}
