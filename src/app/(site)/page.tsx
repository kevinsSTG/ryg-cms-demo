import { connection } from "next/server";
import { LandingPage } from "@/components/site/landing-page";
import { resolveContent } from "@/content/resolve";
import { contentStore } from "@/content/store";

// Rendered on every request, never prerendered or cached, because schedules
// make the page depend on the clock (ADR-0004). The whole page is content, so
// there is no useful static shell: the route blocks instead of streaming.
export const instant = false;

export default async function HomePage() {
  // Before the read: better-sqlite3 is synchronous, so without this the query
  // would run once at build time and the page would never change.
  await connection();
  const { document } = await contentStore().getPublished();
  return <LandingPage content={resolveContent(document, new Date())} />;
}
