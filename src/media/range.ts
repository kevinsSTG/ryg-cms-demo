export type ByteRange = { start: number; end: number };

/**
 * Parses a single-range HTTP `Range` header against a file of `size` bytes.
 * Returns null to serve the whole file (no header, or one we don't handle,
 * such as multiple ranges), or "unsatisfiable" for a 416 response.
 * Browsers need this to seek in, and in Safari to play, video.
 */
export function parseRange(header: string | null, size: number): ByteRange | "unsatisfiable" | null {
  const match = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match) return null;
  const [, from, to] = match;
  if (from === "" && to === "") return null;

  if (from === "") {
    const length = Number(to);
    if (length === 0) return "unsatisfiable";
    return { start: Math.max(size - length, 0), end: size - 1 };
  }

  const start = Number(from);
  const end = to === "" ? size - 1 : Math.min(Number(to), size - 1);
  if (start >= size || start > end) return "unsatisfiable";
  return { start, end };
}
