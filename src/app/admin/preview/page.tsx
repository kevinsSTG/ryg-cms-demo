import type { Metadata } from "next";
import { PreviewBridge } from "@/components/admin/preview-bridge";
import { parsePreviewDate } from "@/components/admin/preview-messages";
import { LandingPage } from "@/components/site/landing-page";
import { resolveContent } from "@/content/resolve";
import { readDraft } from "../data";

export const metadata: Metadata = {
  title: "Preview · Redtail Golf Center",
  robots: { index: false, follow: false },
};

// The preview: the real landing page rendered from the draft, shown inside the
// admin in an iframe so that the page's breakpoints follow the chosen device
// width. Like the public page it renders on every request and is never
// prerendered or cached (ADR-0004); readDraft() waits for the request and
// passes the authorization seam (ADR-0005). There is no useful static shell.
export const instant = false;

export default async function PreviewPage({ searchParams }: PageProps<"/admin/preview">) {
  const draft = await readDraft();
  // The preview date: the moment the preview pretends it is, named by `?at=`
  // (an ISO 8601 instant), or now. The editor changes it without reloading.
  const chosen = parsePreviewDate((await searchParams).at);
  const previewDate = chosen ?? new Date();
  return (
    <>
      <LandingPage content={resolveContent(draft.document, previewDate)} />
      <PreviewBridge draftSavedAt={draft.updatedAt.toISOString()} previewDate={chosen?.toISOString() ?? null} />
    </>
  );
}
