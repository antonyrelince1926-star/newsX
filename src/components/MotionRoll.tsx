"use client";

import { Radio } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { NewsStory } from "@/types/news";

/**
 * MotionRoll — continuous headline ticker.
 *
 * Displays current live headlines in a reduced-motion-aware ticker.
 */
export function MotionRoll({ stories }: { stories: NewsStory[] }) {
  // Read the reduced-motion preference on the client to avoid SSR
  // mismatch. While we are hydrating, default to "no preference" so
  // the animation plays on first paint.
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const latestStories = stories.slice(0, 12);
  const tickerItems = [...latestStories, ...latestStories];

  return (
    <div
      role="region"
      aria-label="News headlines ticker"
      className={cn(
        "newsx-ticker group/ticker border-b border-hairline bg-surface",
        "h-10",
      )}
    >
      <div className="mx-auto flex h-full max-w-7xl items-center gap-3 overflow-hidden px-4 sm:px-6 lg:px-8">
        <span className="hidden shrink-0 items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted sm:inline-flex">
          <Radio className="h-3 w-3 text-brand" aria-hidden="true" />
          {stories.length > 0 ? "Live" : "News"}
        </span>

        {stories.length > 0 ? (
          <div className="relative flex-1 overflow-hidden">
            <div
              className={cn(
                "flex w-max items-center gap-10 whitespace-nowrap",
                reduceMotion
                  ? ""
                  : "motion-safe:animate-marquee group-hover/ticker:[animation-play-state:paused]",
              )}
            >
              {tickerItems.map((story, idx) => (
                <span
                  key={`${story.id}-${idx}`}
                  className="inline-flex items-center gap-3 text-sm text-ink"
                >
                  <span className="inline-block h-1 w-1 shrink-0 rounded-full bg-brand" />
                  <span className="font-medium">
                    {story.teaserHeadline ?? story.headline}
                  </span>
                </span>
              ))}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-surface to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-surface to-transparent"
            />
          </div>
        ) : (
          <span className="text-sm text-muted">
            Headlines from live publisher feeds will appear here.
          </span>
        )}
      </div>
    </div>
  );
}