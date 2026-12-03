import { describe, expect, it } from "vitest";
import { FRAME_GUTTER, fitDevice } from "./devices";

const pane = (width: number, height: number) => ({ width: width + 2 * FRAME_GUTTER, height: height + 2 * FRAME_GUTTER });

describe("fitDevice", () => {
  it("shows a device that fits at its real size, as tall as the pane", () => {
    expect(fitDevice(390, pane(800, 900))).toEqual({ width: 390, height: 900, scale: 1 });
  });

  it("shrinks a wider device to the pane's width and keeps the frame filling the pane's height", () => {
    const fit = fitDevice(1440, pane(720, 900));
    expect(fit.scale).toBe(0.5);
    expect(fit.width).toBe(1440);
    expect(fit.height).toBe(1800); // 900px on screen once scaled
  });

  it("never enlarges a device", () => {
    expect(fitDevice(768, pane(2000, 900)).scale).toBe(1);
  });

  it("copes with a pane that has not been measured yet", () => {
    expect(fitDevice(1440, { width: 0, height: 0 })).toEqual({ width: 1440, height: 0, scale: 1 });
  });
});
