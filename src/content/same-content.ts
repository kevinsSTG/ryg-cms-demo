import type { ContentDocument } from "./schema";

/**
 * Whether two content documents hold the same content. Key order is ignored,
 * because the admin builds new objects in its own order while documents read
 * from the store come out in the schema's order; array order is display order,
 * so it counts.
 */
export function sameContent(a: ContentDocument, b: ContentDocument): boolean {
  return canonicalJson(a) === canonicalJson(b);
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v !== null && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)))
      : v,
  );
}
