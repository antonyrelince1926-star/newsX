"use client";

import { ALL_CATEGORIES } from "@/types/news";
import type { CategoryFilter } from "@/types/news";
import { cn } from "@/lib/utils";

interface CategoryFiltersProps {
  active: CategoryFilter;
  onChange: (next: CategoryFilter) => void;
  /** Total count per category (including multi-category stories). */
  counts: Record<CategoryFilter, number>;
}

const FILTER_ORDER: CategoryFilter[] = ["All", ...ALL_CATEGORIES];

export function CategoryFilters({
  active,
  onChange,
  counts,
}: CategoryFiltersProps) {
  return (
    <nav
      aria-label="News categories"
      className="newsx-category-nav mb-4 border-b border-hairline bg-transparent"
    >
      <div className="newsx-scrollbar flex gap-5 overflow-x-auto pt-2">
        {FILTER_ORDER.map((filter) => {
          const isActive = filter === active;
          return (
              <button
                key={filter}
                type="button"
                onClick={() => onChange(filter)}
                aria-pressed={isActive}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-none border-x-0 border-t-0 border-b-2 px-1 pb-3 pt-2 text-sm font-semibold uppercase tracking-[0.1em] transition-base",
                  isActive
                    ? "border-brand bg-transparent text-brand"
                    : "border-transparent bg-transparent text-muted hover:border-brand/50 hover:text-ink",
                )}
              >
                <span>{filter}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                    isActive
                      ? "bg-brand-soft text-brand"
                      : "bg-surface-muted text-muted",
                  )}
                >
                  {counts[filter]}
                </span>
              </button>
            );
        })}
      </div>
    </nav>
  );
}