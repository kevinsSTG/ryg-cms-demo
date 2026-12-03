import { connection } from "next/server";
import { requireEditor } from "@/auth/require-editor";
import { contentStore, type Draft, type Media } from "@/content/store";

// Reads for the admin's server components. Each waits for a real request,
// because better-sqlite3 is synchronous and would otherwise run once at build
// time (ADR-0004), and each passes the authorization seam first (ADR-0005).

/** The draft, for editing or previewing. Visitors never see it. */
export async function readDraft(): Promise<Draft> {
  await connection();
  await requireEditor();
  return contentStore().getDraft();
}

/** Everything the media table knows, for showing which image an item uses. */
export async function readMedia(): Promise<Media[]> {
  await connection();
  await requireEditor();
  return contentStore().listMedia();
}
