
"use client";

import type { NewsStory } from "@/types/news";
import { NewsCard } from "./NewsCard";

interface NewsFeedProps {
  stories: NewsStory[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function NewsFeed({ stories, selectedId, onSelect }: NewsFeedProps) {
  if (stories.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
        <h3 className="text-base font-semibold text-ink">
          No stories in this category
        </h3>
        <p className="mt-2 text-sm text-muted">
          Try another category or search term. New articles arrive with the
          publishers&apos; RSS feeds.
        </p>
      </div>
    );
  }

  return (
    <ul
      role="list"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      {stories.map((story) => (
        <li key={story.id} className="min-w-0">
          <NewsCard
            story={story}
            isSelected={story.id === selectedId}
            onSelect={() => onSelect(story.id)}
          />
        </li>
      ))}
    </ul>
  );
}
