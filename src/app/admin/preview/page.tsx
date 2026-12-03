import type { Metadata } from "next";
import { PreviewBridge } from "@/components/admin/preview-bridge";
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

export default async function PreviewPage() {
  const draft = await readDraft();
  // The moment the preview pretends it is. Build step 5 replaces the real time
  // with the editor's preview date.
  const previewDate = new Date();
  return (
    <>
      <LandingPage content={resolveContent(draft.document, previewDate)} />
      <PreviewBridge draftSavedAt={draft.updatedAt.toISOString()} />
    </>
  );
}
