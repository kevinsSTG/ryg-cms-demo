// Times in the admin are shown and entered in the business's timezone
// (ADR-0004), whatever the editor's computer is set to, which also makes the
// server and browser render the same text. They are stored in UTC.
export const BUSINESS_TIME_ZONE = "America/Los_Angeles";

/** What editors are told the times are in. */
export const BUSINESS_TIME_ZONE_NAME = "Pacific time";

const adminTime = new Intl.DateTimeFormat("en-US", {
  timeZone: BUSINESS_TIME_ZONE,
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const adminTimeWithWeekday = new Intl.DateTimeFormat("en-US", {
  timeZone: BUSINESS_TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

/** "Dec 2, 4:59 PM", in the business's timezone. */
export function formatAdminTime(date: Date | string): string {
  return adminTime.format(typeof date === "string" ? new Date(date) : date);
}

/** "Thu, Dec 24, 2026, 11:59 PM PST": unambiguous, for hints and tooltips. */
export function formatFullAdminTime(date: Date | string): string {
  return adminTimeWithWeekday.format(typeof date === "string" ? new Date(date) : date);
}

// ---------------------------------------------------------------------------
// Wall-clock time in the business's timezone, as a `datetime-local` input
// holds it ("2026-12-24T23:59"), to and from a UTC instant.

const wallClock = new Intl.DateTimeFormat("en-US", {
  timeZone: BUSINESS_TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

type WallParts = { year: number; month: number; day: number; hour: number; minute: number; second: number };

function wallParts(ms: number): WallParts {
  const parts: Record<string, number> = {};
  for (const part of wallClock.formatToParts(ms)) {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
  }
  return parts as WallParts;
}

/** The wall time read as if it were UTC, in milliseconds. Handles years below 100, unlike Date.UTC. */
function wallAsUtc({ year, month, day, hour, minute, second }: WallParts): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  return date.getTime();
}

/** How far the business's clock is ahead of UTC at instant `ms` (negative in the Americas). */
function offsetAt(ms: number): number {
  const whole = Math.floor(ms / 1000) * 1000;
  return wallAsUtc(wallParts(whole)) - whole;
}

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** The business's wall-clock time at `instant`, as a `datetime-local` value: "2026-12-24T23:59". */
export function toBusinessWallTime(instant: Date | string): string {
  const p = wallParts(new Date(instant).getTime());
  return `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

const WALL_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

/** Years an editor can mean. Typing a year digit by digit passes through 0002, 0020 and 0202. */
const FIRST_YEAR = 2000;
const LAST_YEAR = 2999;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The UTC instant at which the business's clocks show `wall`, as ISO 8601
 * with a `Z` and no milliseconds, or null if `wall` is not a complete wall
 * time in a plausible year.
 *
 * Daylight-saving changes are resolved as most calendars do: a time that
 * occurs twice (1:30 AM on the night clocks go back) means the first one, and
 * a time that never occurs (2:30 AM on the night clocks go forward) means the
 * same distance past the change (3:30 AM).
 */
export function fromBusinessWallTime(wall: string): string | null {
  const match = WALL_TIME.exec(wall);
  if (!match) return null;
  const [year, month, day, hour, minute, second = 0] = match.slice(1).map((n) => Number(n ?? 0));
  if (year < FIRST_YEAR || year > LAST_YEAR || month < 1 || month > 12 || hour > 23 || minute > 59) return null;
  const parts = { year, month, day, hour, minute, second };
  const local = wallAsUtc(parts);
  // Rejects 31 February and the like, which Date would roll into March.
  if (new Date(local).getUTCDate() !== day) return null;

  // The offsets in force a day either side; at most one change lies between.
  const before = offsetAt(local - DAY_MS);
  const after = offsetAt(local + DAY_MS);
  const candidates = [...new Set([before, after])]
    .map((offset) => local - offset)
    .filter((t) => offsetAt(t) === local - t)
    .sort((a, b) => a - b);
  // No candidate: the wall time falls in the gap when clocks go forward.
  const instant = candidates[0] ?? local - before;
  return new Date(instant).toISOString().replace(".000Z", "Z");
}
