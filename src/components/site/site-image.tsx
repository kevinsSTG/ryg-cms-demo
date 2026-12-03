import Image from "next/image";
import type { ImageUse } from "@/content/schema";
import { mediaUrl } from "@/media/url";

/** Fills its positioned parent, cropped around the image's focal point. */
export function SiteImage({
  image,
  sizes,
  className = "",
  preload = false,
}: {
  image: ImageUse;
  sizes: string;
  className?: string;
  /** For the largest above-the-fold image only. */
  preload?: boolean;
}) {
  return (
    <Image
      src={mediaUrl(image.mediaId)}
      alt={image.decorative ? "" : image.alt}
      fill
      sizes={sizes}
      preload={preload}
      className={`object-cover ${className}`}
      style={{ objectPosition: `${image.focalPoint.x}% ${image.focalPoint.y}%` }}
    />
  );
}
