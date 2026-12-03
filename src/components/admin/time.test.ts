import { describe, expect, it } from "vitest";
import { formatAdminTime, formatFullAdminTime, fromBusinessWallTime, toBusinessWallTime } from "./time";

// The business is in America/Los_Angeles. In 2026 clocks go forward on
// March 8 at 2:00 AM (to 3:00 AM) and back on November 1 at 2:00 AM (to 1:00 AM).

describe("fromBusinessWallTime", () => {
  it("reads winter times as UTC-8 and summer times as UTC-7", () => {
    expect(fromBusinessWallTime("2026-12-25T00:00")).toBe("2026-12-25T08:00:00Z");
    expect(fromBusinessWallTime("2026-07-04T09:30")).toBe("2026-07-04T16:30:00Z");
  });

  it("uses the offset of the day itself, not the offset in force today", () => {
    expect(fromBusinessWallTime("2026-03-07T12:00")).toBe("2026-03-07T20:00:00Z");
    expect(fromBusinessWallTime("2026-03-09T12:00")).toBe("2026-03-09T19:00:00Z");
    expect(fromBusinessWallTime("2026-10-31T12:00")).toBe("2026-10-31T19:00:00Z");
    expect(fromBusinessWallTime("2026-11-02T12:00")).toBe("2026-11-02T20:00:00Z");
  });

  it("handles the hours either side of the spring change", () => {
    expect(fromBusinessWallTime("2026-03-08T01:59")).toBe("2026-03-08T09:59:00Z");
    expect(fromBusinessWallTime("2026-03-08T03:00")).toBe("2026-03-08T10:00:00Z");
  });

  it("moves a time that never happens, in the spring gap, forward by the gap", () => {
    expect(fromBusinessWallTime("2026-03-08T02:30")).toBe("2026-03-08T10:30:00Z");
    expect(toBusinessWallTime("2026-03-08T10:30:00Z")).toBe("2026-03-08T03:30");
  });

  it("takes the first of a time that happens twice, in the autumn overlap", () => {
    expect(fromBusinessWallTime("2026-11-01T01:30")).toBe("2026-11-01T08:30:00Z");
    // The second 1:30 AM shows as 1:30 AM too, but cannot be typed in.
    expect(toBusinessWallTime("2026-11-01T09:30:00Z")).toBe("2026-11-01T01:30");
    expect(fromBusinessWallTime("2026-11-01T02:00")).toBe("2026-11-01T10:00:00Z");
  });

  it("accepts seconds but stores whole instants without milliseconds", () => {
    expect(fromBusinessWallTime("2026-12-24T23:59:30")).toBe("2026-12-25T07:59:30Z");
  });

  it("refuses what is not a complete, real wall time in a plausible year", () => {
    for (const wall of ["", "2026-12-24", "2026-02-31T10:00", "2026-13-01T10:00", "0002-12-24T10:00", "0202-12-24T10:00", "2026-12-24T24:00", "tomorrow"]) {
      expect(fromBusinessWallTime(wall)).toBeNull();
    }
  });
});

describe("toBusinessWallTime", () => {
  it("shows a UTC instant as the business's wall-clock time", () => {
    expect(toBusinessWallTime("2026-12-25T08:00:00Z")).toBe("2026-12-25T00:00");
    expect(toBusinessWallTime(new Date("2026-07-04T16:30:00Z"))).toBe("2026-07-04T09:30");
  });

  it("round-trips every quarter hour through both changes of 2026, except the hour that repeats", () => {
    const start = Date.parse("2026-03-07T00:00:00Z");
    for (let t = start; t < start + 3 * 86_400_000; t += 15 * 60_000) {
      expect(fromBusinessWallTime(toBusinessWallTime(new Date(t)))).toBe(new Date(t).toISOString().replace(".000Z", "Z"));
    }
    const autumn = Date.parse("2026-10-31T00:00:00Z");
    for (let t = autumn; t < autumn + 3 * 86_400_000; t += 15 * 60_000) {
      const wall = toBusinessWallTime(new Date(t));
      const back = Date.parse(fromBusinessWallTime(wall)!);
      // The repeated hour comes back as its first occurrence, an hour earlier.
      expect([t, t - 3_600_000]).toContain(back);
      expect(toBusinessWallTime(new Date(back))).toBe(wall);
    }
  });
});

describe("formatting", () => {
  it("shows times in the business's timezone", () => {
    expect(formatAdminTime("2026-12-25T07:59:00Z")).toBe("Dec 24, 11:59 PM");
    expect(formatFullAdminTime("2026-12-25T07:59:00Z")).toBe("Thu, Dec 24, 2026, 11:59 PM PST");
  });
});
