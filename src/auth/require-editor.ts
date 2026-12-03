import type { Actor } from "@/content/store";

// The authorization seam (ADR-0005). Every server function that changes
// content or media, and every read of the draft, calls requireEditor() first,
// inside the function: server functions are reachable over HTTP without the
// admin's pages, so checking only the /admin route would leave them open.
//
// The demo has no sign-in, so both checks return a fixed demo editor. That is
// deliberate, not dead code: real authentication (expected: Microsoft Entra
// ID) replaces the bodies of these two functions and nothing else. They are
// async because a real check reads the session.

/** A person who changes content through the admin. Recorded as the actor on publish. */
export type Editor = Actor;

const DEMO_EDITOR: Editor = { id: "demo-editor", name: "Demo editor" };

/**
 * Returns the editor making this request, or throws if there is none. Call it
 * before every write and every draft read.
 */
export async function requireEditor(): Promise<Editor> {
  return DEMO_EDITOR;
}

/**
 * Returns the editor making this request if they may publish, or throws.
 * Kept separate from requireEditor() so an editor/publisher split can be added
 * without touching call sites. In the demo every editor may publish.
 */
export async function requirePublisher(): Promise<Editor> {
  return requireEditor();
}
