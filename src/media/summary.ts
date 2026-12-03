import { isSeedMedia, type Media } from "@/content/store";

/** What the admin knows about one media file. */
export type MediaSummary = {
  id: string;
  name: string;
  contentType: string;
  width: number;
  height: number;
  /** Seed media is never deleted: a demo reset needs it. */
  seed: boolean;
};

export function summarizeMedia({ id, name, contentType, width, height }: Media): MediaSummary {
  return { id, name, contentType, width, height, seed: isSeedMedia(id) };
}
