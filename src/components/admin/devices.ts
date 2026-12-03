// The device widths the preview offers. The preview iframe is given the
// device's width in CSS pixels, so the site's breakpoints respond to it as
// they would on the device, and is scaled down to fit when the pane is
// narrower. The site uses its phone layout below 1024px and puts the promo
// arrows beside the slide from 1280px; the design's artboards are 390px and
// 1440px wide.

export const DEVICES = [
  { id: "phone", label: "Phone", width: 390 },
  { id: "tablet", label: "Tablet", width: 768 },
  { id: "desktop", label: "Desktop", width: 1440 },
] as const;

export type Device = (typeof DEVICES)[number];
export type DeviceId = Device["id"];

/** Space kept between the frame and the edges of the pane. */
export const FRAME_GUTTER = 16;

export type FrameFit = {
  /** The iframe's size in CSS pixels before scaling: what the page inside sees. */
  width: number;
  height: number;
  /** How much the iframe is shrunk to fit; 1 when it fits as it is. */
  scale: number;
};

/**
 * Fits a device into a pane: as wide as the device, shrunk (never enlarged)
 * to fit the pane's width, and as tall as the pane, so the page scrolls inside
 * the frame.
 */
export function fitDevice(deviceWidth: number, pane: { width: number; height: number }): FrameFit {
  const room = { width: Math.max(0, pane.width - 2 * FRAME_GUTTER), height: Math.max(0, pane.height - 2 * FRAME_GUTTER) };
  const scale = room.width > 0 ? Math.min(1, room.width / deviceWidth) : 1;
  return { width: deviceWidth, height: Math.round(room.height / scale), scale };
}
