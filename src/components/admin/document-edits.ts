import type { z } from "zod";
import type { ContentDocument, Toggle } from "@/content/schema";

// Pure helpers for editing the content document in the admin. Every edit
// returns a new value; the admin never mutates the document in place.

/** Where a value sits in the content document, as Zod reports issue paths. */
export type Path = ReadonlyArray<string | number>;

/** A stable string for a path: `promoCarousel.slides.1.title`. */
export const pathKey = (path: Path) => path.join(".");

/** The DOM id of the field editing the value at `path`. */
export const fieldId = (path: Path) => `field-${path.join("-")}`;

/** What every field component receives: a value, a way to change it, and where it lives. */
export type FieldProps<T> = { value: T; onChange: (value: T) => void; path: Path };

/**
 * Binds the properties of one object to field props, so a form can write
 * `{...field("title")}` instead of spelling out value, onChange and path.
 */
export function bindFields<T extends object>(value: T, onChange: (value: T) => void, path: Path) {
  return <K extends keyof T & string>(key: K): FieldProps<T[K]> => ({
    value: value[key],
    onChange: (next) => onChange({ ...value, [key]: next }),
    path: [...path, key],
  });
}

export function replaceAt<T>(items: readonly T[], index: number, item: T): T[] {
  return items.map((existing, i) => (i === index ? item : existing));
}

export function removeAt<T>(items: readonly T[], index: number): T[] {
  return items.filter((_, i) => i !== index);
}

export function insertAt<T>(items: readonly T[], index: number, item: T): T[] {
  return [...items.slice(0, index), item, ...items.slice(index)];
}

/** Moves the item at `from` so that it ends up at `to`. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || from >= items.length || to < 0 || to >= items.length) return [...items];
  const next = removeAt(items, from);
  return insertAt(next, to, items[from]);
}

const MAX_ID_LENGTH = 64;

/**
 * An item id that no item in `items` has: `stem`, else `stem-2`, `stem-3`…
 * Ids follow the schema's pattern: lowercase letters, digits and hyphens.
 */
export function unusedId(stem: string, items: ReadonlyArray<{ id: string }>): string {
  const taken = new Set(items.map((item) => item.id));
  const base = stem
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "item";
  for (let n = 1; ; n++) {
    const suffix = n === 1 ? "" : `-${n}`;
    const candidate = base.slice(0, MAX_ID_LENGTH - suffix.length) + suffix;
    if (!taken.has(candidate)) return candidate;
  }
}

/**
 * Inserts a copy of the item at `index` right after it. The copy gets a new id
 * and starts disabled, so duplicating never changes the page by itself.
 */
export function duplicateAt<T extends Toggle>(items: readonly T[], index: number): T[] {
  const original = items[index];
  const copy: T = { ...structuredClone(original), id: unusedId(`${original.id}-copy`, items), enabled: false };
  return insertAt(items, index + 1, copy);
}

/** The sortable lists whose items open and close in the admin. */
export type ExpandableList = "hero-button" | "slide" | "tile";

/** Names one item of one list, for remembering which items are open. */
export const expansionKey = (list: ExpandableList, id: string) => `${list}:${id}`;

/** The list item that holds the value at `path`, if it is inside one. */
export function expansionKeyForPath(doc: ContentDocument, path: Path): string | null {
  const [section, key, index] = path;
  if (typeof index !== "number") return null;
  const lists: Array<[ExpandableList, boolean, ReadonlyArray<{ id: string }>]> = [
    ["hero-button", section === "hero" && key === "buttons", doc.hero.buttons],
    ["slide", section === "promoCarousel" && key === "slides", doc.promoCarousel.slides],
    ["tile", section === "tileRow" && key === "tiles", doc.tileRow.tiles],
  ];
  const match = lists.find(([, matches]) => matches);
  const item = match?.[2][index];
  return match && item ? expansionKey(match[0], item.id) : null;
}

/** Validation messages grouped by the path they belong to. */
export type IssueMap = ReadonlyMap<string, string[]>;

export function groupIssues(issues: ReadonlyArray<z.core.$ZodIssue>): IssueMap {
  const map = new Map<string, string[]>();
  for (const issue of issues) {
    const key = pathKey(issue.path.map((part) => (typeof part === "symbol" ? String(part) : part)));
    map.set(key, [...(map.get(key) ?? []), issue.message]);
  }
  return map;
}

/**
 * How many values at `path` or inside it have issues. A value can break two
 * rules at once (an empty link is both missing and not a link); it counts once,
 * because the editor fixes it once.
 */
export function countIssuesWithin(issues: IssueMap, path: Path): number {
  const prefix = pathKey(path);
  let count = 0;
  for (const key of issues.keys()) {
    if (key === prefix || key.startsWith(`${prefix}.`)) count += 1;
  }
  return count;
}
