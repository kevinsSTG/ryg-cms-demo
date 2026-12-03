import { connection } from "next/server";
import { LandingPage } from "@/components/site/landing-page";
import { resolveContent } from "@/content/resolve";
import { seedContent } from "@/content/seed";

// Rendered on every request, never prerendered or cached, because schedules
// make the page depend on the clock (ADR-0004). The whole page is content, so
// there is no useful static shell: the route blocks instead of streaming.
export const instant = false;

export default async function HomePage() {
  await connection();
  // Build step 2 replaces the seed with the newest published version.
  return <LandingPage content={resolveContent(seedContent, new Date())} />;
}
