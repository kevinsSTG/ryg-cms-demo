import { useEffect, useMemo, useState } from "react";

// Autosave for the draft. The stored draft is always valid (the store refuses
// anything the schema refuses), so only a valid document is sent; while the
// form holds an invalid one, the last valid draft stays saved and the editor
// is told what to fix.

/** How long typing must pause before the draft is saved. */
const AUTOSAVE_DELAY_MS = 800;

export type SaveResult = { ok: true; savedAt: string } | { ok: false; error: string };

export type SaveStatus =
  | { kind: "saved"; savedAt: Date }
  | { kind: "saving" }
  | { kind: "invalid" }
  | { kind: "failed"; message: string };

export function useAutosave<T>({
  value,
  valid,
  savedAt,
  save,
}: {
  value: T;
  valid: boolean;
  /** When the value the form started from was saved. */
  savedAt: string;
  save: (value: T) => Promise<SaveResult>;
}): { status: SaveStatus; unsaved: boolean; retry: () => void } {
  const json = useMemo(() => JSON.stringify(value), [value]);
  const [saved, setSaved] = useState(() => ({ json, at: new Date(savedAt) }));
  const [failure, setFailure] = useState<{ json: string; message: string } | null>(null);
  const unsaved = json !== saved.json;
  const failed = failure !== null && failure.json === json;

  useEffect(() => {
    // A failed value waits for a retry or a new edit instead of looping.
    if (!unsaved || !valid || failed) return;
    const timer = setTimeout(async () => {
      try {
        // Next.js sends server functions one at a time, so saves land in order.
        const result = await save(JSON.parse(json) as T);
        if (result.ok) {
          setSaved({ json, at: new Date(result.savedAt) });
          setFailure(null);
        } else {
          setFailure({ json, message: result.error });
        }
      } catch {
        setFailure({ json, message: "The server could not be reached." });
      }
    }, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [json, unsaved, valid, failed, save]);

  // Leaving with changes that are not saved yet asks first.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const status: SaveStatus = !unsaved
    ? { kind: "saved", savedAt: saved.at }
    : !valid
      ? { kind: "invalid" }
      : failed
        ? { kind: "failed", message: failure.message }
        : { kind: "saving" };

  return { status, unsaved, retry: () => setFailure(null) };
}
