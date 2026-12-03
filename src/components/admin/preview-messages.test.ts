import { describe, expect, it } from "vitest";
import { isPreviewDateMessage, isPreviewRenderedMessage, parsePreviewDate, previewUrl, sameMoment } from "./preview-messages";

describe("the preview date in the preview's URL", () => {
  it("round-trips through ?at=", () => {
    const at = "2026-12-26T18:00:00.000Z";
    const url = new URL(previewUrl(at), "http://localhost");
    expect(url.pathname).toBe("/admin/preview");
    expect(parsePreviewDate(url.searchParams.get("at") ?? undefined)?.toISOString()).toBe(at);
    expect(previewUrl(null)).toBe("/admin/preview");
  });

  it("shows now for anything that is not a full instant", () => {
    for (const at of [undefined, "", "tomorrow", "2026-12-26", "2026-12-26T18:00", ["2026-12-26T18:00:00Z"], "2026-13-45T99:00:00Z"]) {
      expect(parsePreviewDate(at)).toBeNull();
    }
    expect(parsePreviewDate("2026-12-26T10:00:00-08:00")?.toISOString()).toBe("2026-12-26T18:00:00.000Z");
  });

  it("compares moments, not spellings", () => {
    expect(sameMoment("2026-12-26T18:00:00Z", "2026-12-26T18:00:00.000Z")).toBe(true);
    expect(sameMoment(null, null)).toBe(true);
    expect(sameMoment(null, "2026-12-26T18:00:00Z")).toBe(false);
  });
});

describe("messages", () => {
  it("accepts only well-formed preview-date and preview-rendered messages", () => {
    expect(isPreviewDateMessage({ type: "preview-date", at: null })).toBe(true);
    expect(isPreviewDateMessage({ type: "preview-date", at: "2026-12-26T18:00:00Z" })).toBe(true);
    expect(isPreviewDateMessage({ type: "preview-date", at: "javascript:alert(1)" })).toBe(false);
    expect(isPreviewRenderedMessage({ type: "preview-rendered", draftSavedAt: "x", previewDate: null })).toBe(true);
    expect(isPreviewRenderedMessage({ type: "preview-rendered", draftSavedAt: "x" })).toBe(false);
  });
});
