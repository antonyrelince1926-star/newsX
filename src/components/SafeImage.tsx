"use client";

import { useEffect, useState } from "react";
import { buildThumbnailUrl, cn } from "@/lib/utils";
import type { Category } from "@/types/news";

interface SafeImageProps {
  src: string;
  alt: string;
  fallbackSrc?: string;
  className?: string;
  category?: Category;
  /** Optional aspect-ratio class (e.g. "aspect-[16/10]"). */
  aspectClass?: string;
}

/**
 * An <img> wrapper that:
 *  - prevents layout shift with a fixed aspect ratio
 *  - swaps directly to a generated editorial PNG thumbnail if a publisher image fails or is absent
 *  - never displays placeholder boxes or "no image available" text
 */
export function SafeImage({
  src,
  alt,
  fallbackSrc,
  className,
  category = "Technology",
  aspectClass = "aspect-[16/10]",
}: SafeImageProps) {
  const autoThumbnail =
    fallbackSrc ||
    buildThumbnailUrl({
      headline: alt.replace(
        /^(?:AI|Technology)\s+(?:editorial (?:illustration|visual|thumbnail)|news photography)\s+(?:for:?\s*)/i,
        "",
      ),
      category,
      source: "NewsX",
    });

  const [activeSrc, setActiveSrc] = useState(src || autoThumbnail);

  useEffect(() => {
    setActiveSrc(src || autoThumbnail);
  }, [src, autoThumbnail]);

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden bg-surface-muted",
        aspectClass,
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={activeSrc}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (activeSrc !== autoThumbnail) {
            setActiveSrc(autoThumbnail);
          }
        }}
        className="h-full w-full object-cover"
      />
    </div>
  );
}