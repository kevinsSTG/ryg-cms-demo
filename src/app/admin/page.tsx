import type { Metadata } from "next";
import { DraftEditor } from "@/components/admin/draft-editor";
import { readDraft, readMedia } from "./data";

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
  const [draft, media] = await Promise.all([readDraft(), readMedia()]);
  return (
    <DraftEditor
      initialDocument={draft.document}
      savedAt={draft.updatedAt.toISOString()}
      media={media.map(({ id, name, width, height, contentType }) => ({ id, name, width, height, contentType }))}
    />
  );
}
