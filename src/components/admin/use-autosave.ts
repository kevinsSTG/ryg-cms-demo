import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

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

export function useAutosave<T, R extends SaveResult>({
  value,
  valid,
  savedAt,
  save,
  onSaved,
  paused = false,
}: {
  value: T;
  valid: boolean;
  /** When the value the form started from was saved. */
  savedAt: string;
  save: (value: T) => Promise<R>;
  /** Called with the server's answer each time a save lands. */
  onSaved?: (result: Extract<R, { ok: true }>) => void;
  /** While true nothing new is sent, and a waiting save is dropped. A save already sent still lands. */
  paused?: boolean;
}): {
  status: SaveStatus;
  unsaved: boolean;
  /** When the stored draft was saved: by the newest save that landed, or as given to reset(). */
  savedAt: Date;
  retry: () => void;
  /**
   * Declares that `value` is what is stored now, saved at `savedAt`, as after
   * a revert. Saves sent before the reset no longer change anything when
   * they land.
   */
  reset: (value: T, savedAt: string) => void;
} {
  const json = useMemo(() => JSON.stringify(value), [value]);
  const [saved, setSaved] = useState(() => ({ json, at: new Date(savedAt) }));
  const [failure, setFailure] = useState<{ json: string; message: string } | null>(null);
  // Bumped by reset(), so the answer to a save sent before it is ignored.
  const generation = useRef(0);
  const unsaved = json !== saved.json;
  const failed = failure !== null && failure.json === json;
  const notifySaved = useEffectEvent((result: Extract<R, { ok: true }>) => onSaved?.(result));

  useEffect(() => {
    // A failed value waits for a retry or a new edit instead of looping.
    if (paused || !unsaved || !valid || failed) return;
    const timer = setTimeout(async () => {
      const sentIn = generation.current;
      try {
        // Next.js sends server functions one at a time, so saves land in order.
        const result = await save(JSON.parse(json) as T);
        if (generation.current !== sentIn) return;
        if (result.ok) {
          setSaved({ json, at: new Date(result.savedAt) });
          setFailure(null);
          notifySaved(result as Extract<R, { ok: true }>);
        } else {
          setFailure({ json, message: result.error });
        }
      } catch {
        if (generation.current !== sentIn) return;
        setFailure({ json, message: "The server could not be reached." });
      }
    }, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [json, unsaved, valid, failed, paused, save]);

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

  return {
    status,
    unsaved,
    savedAt: saved.at,
    retry: () => setFailure(null),
    reset: (resetValue, resetAt) => {
      generation.current += 1;
      setSaved({ json: JSON.stringify(resetValue), at: new Date(resetAt) });
      setFailure(null);
    },
  };
}
