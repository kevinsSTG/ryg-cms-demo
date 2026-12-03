"use client";

import { useCallback } from "react";

/**
 * The hero's decorative background video: blurred, looping, at 0.6× speed.
 * Started from script rather than `autoPlay`, because React does not render the
 * `muted` attribute on the server and browsers refuse to autoplay unmuted
 * video. Stays on its poster when the visitor prefers reduced motion.
 */
export function HeroVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useCallback((video: HTMLVideoElement | null) => {
    if (!video) return;
    video.muted = true;
    video.defaultPlaybackRate = 0.6;
    video.playbackRate = 0.6;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.play().catch(() => {});
    }
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden="true"
      className="absolute -inset-[30px] block h-[calc(100%+60px)] w-[calc(100%+60px)] max-w-none object-cover blur-[6px]"
    />
  );
}
