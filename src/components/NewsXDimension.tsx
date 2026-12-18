
"use client";

import { ChevronDown } from "lucide-react";
import type { AnalysisSegment } from "@/types/news";
import { cn } from "@/lib/utils";
import { useId } from "react";

interface NewsXDimensionProps {
  index: number;
  title: string;
  segment: AnalysisSegment;
  isExpanded: boolean;
  onToggle: () => void;
}

export function NewsXDimension({
  index,
  title,
  segment,
  isExpanded,
  onToggle,
}: NewsXDimensionProps) {
  const bodyId = useId();

  return (
    <section
      data-expanded={isExpanded}
      className={cn(
        "newsx-dimension-card group min-w-0 overflow-hidden rounded-2xl border bg-surface transition-base",
        isExpanded
          ? "border-brand/40 shadow-card"
          : "border-line hover:border-brand/40 hover:shadow-card",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls={bodyId}
        className="flex min-h-[96px] w-full items-center justify-between gap-3 p-4 text-left transition-base hover:bg-surface-hover sm:p-5"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-bold tabular-nums transition-base",
              isExpanded
                ? "border-brand bg-brand text-white"
                : "border-line bg-surface-muted text-muted group-hover:border-brand/40 group-hover:text-brand",
            )}
          >
            {String(index).padStart(2, "0")}
          </span>

          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
              Article insight
            </p>
            <h3 className="break-words font-editorial text-lg font-medium leading-snug tracking-tight text-ink sm:text-xl">
              {title}
            </h3>
          </div>
        </div>

        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-base",
            isExpanded
              ? "bg-brand-soft text-brand"
              : "bg-surface-muted text-muted group-hover:text-brand",
          )}
        >
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-200",
              isExpanded && "rotate-180",
            )}
            aria-hidden="true"
          />
        </span>
      </button>

      <div className="border-t border-hairline bg-surface px-4 py-4 sm:px-5">
        <div className="min-w-0 border-l-[3px] border-brand pl-3 sm:pl-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-brand">
            Key takeaway
          </p>

          <p
            className="break-words text-sm font-semibold leading-6 tracking-tight sm:text-base"
            style={{ color: "rgb(var(--ink))" }}
          >
            {segment.insight}
          </p>
        </div>
      </div>

      {isExpanded && (
        <div
          id={bodyId}
          className="animate-fade-in space-y-4 border-t border-hairline bg-surface-muted p-4 sm:p-5"
        >
          {segment.before || segment.now || segment.example ? (
            <div className="space-y-3">
              {segment.before ? (
                <div className="rounded-xl border border-line bg-surface p-3.5">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                    Before
                  </p>
                  <p
                    className="break-words text-sm leading-6"
                    style={{ color: "rgb(var(--ink))" }}
                  >
                    {segment.before}
                  </p>
                </div>
              ) : null}

              {segment.now ? (
                <div className="rounded-xl border border-brand/25 bg-surface p-3.5">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
                    Now
                  </p>
                  <p
                    className="break-words text-sm leading-6"
                    style={{ color: "rgb(var(--ink))" }}
                  >
                    {segment.now}
                  </p>
                </div>
              ) : null}

              {segment.example ? (
                <div className="rounded-xl border border-line bg-surface p-3.5">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                    Practical example
                  </p>
                  <p
                    className="whitespace-pre-line break-words text-sm leading-6"
                    style={{ color: "rgb(var(--ink))" }}
                  >
                    {segment.example}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          {segment.points?.length ? (
            <div className="pt-1">
              <div className="mb-3 flex items-center gap-2">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted">
                  Point-by-point
                </p>
              </div>
              <ol className="space-y-2.5">
                {segment.points.map((point, pointIndex) => (
                  <li
                    key={`${pointIndex}-${point}`}
                    className="flex min-w-0 items-start gap-3"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold tabular-nums text-brand">
                      {String(pointIndex + 1).padStart(2, "0")}
                    </span>
                    <p
                      className="min-w-0 break-words text-sm leading-6"
                      style={{ color: "rgb(var(--ink))" }}
                    >
                      {point}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          ) : !segment.before && !segment.now && !segment.example ? (
            <p className="text-sm leading-6 text-muted">
              Source-grounded points are not available for this story.
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}
