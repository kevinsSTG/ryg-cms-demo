import type { Metadata } from "next";
import { DraftEditor } from "@/components/admin/draft-editor";
import { sameContent } from "@/content/same-content";
import { summarizeMedia } from "@/media/summary";
import { readDraft, readMedia, readPublished } from "./data";

export const metadata: Metadata = {
  title: "Admin · Redtail Golf Center",
  robots: { index: false, follow: false },
};

// The editor shows the draft as it is now, so it renders on every request and
// is never prerendered or cached; readDraft() waits for the request (ADR-0004)
// and passes the authorization seam (ADR-0005). The whole page needs the
// draft, so there is no useful static shell: the route blocks instead.
export const instant = false;

export default async function AdminPage() {
  const [draft, published, media] = await Promise.all([readDraft(), readPublished(), readMedia()]);
  return (
    <DraftEditor
      initialDocument={draft.document}
      savedAt={draft.updatedAt.toISOString()}
      published={{
        id: published.id,
        publishedAt: published.publishedAt.toISOString(),
        publishedBy: published.publishedBy.name,
      }}
      unpublishedChanges={!sameContent(draft.document, published.document)}
      media={media.map(summarizeMedia)}
      renderedAt={new Date().toISOString()}
    />
  );
}
