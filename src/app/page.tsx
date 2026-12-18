"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Search, ShieldCheck, Sparkles } from "lucide-react";
import { Header } from "@/components/Header";
import { MotionRoll } from "@/components/MotionRoll";
import { NewsFeed } from "@/components/NewsFeed";
import { NewsXPanel } from "@/components/NewsXPanel";
import { OpeningAnimation } from "@/components/OpeningAnimation";
import { ProfilePopover } from "@/components/ProfilePopover";
import { CategoryFilters } from "@/components/CategoryFilters";
import { SafeImage } from "@/components/SafeImage";
import { buildThumbnailUrl, cn, formatDate } from "@/lib/utils";
import {
  ALL_CATEGORIES,
  CATEGORY_FOCUS_OPTIONS,
  type CategoryFilter,
  type Interest,
  type NewsStory,
} from "@/types/news";

const INTERESTS_KEY = "newsx.interests.v1";
const TOPICS_KEY = "newsx.topics.v1";
const CATEGORY_FOCUS_KEY = "newsx.categoryFocus.v1";
const AFFINITY_KEY = "newsx.affinity.v1";

const DEFAULT_CATEGORY_FOCUS: Record<Interest, string[]> = {
  AI: [],
  Technology: [],
};

export default function HomePage() {
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>("All");
  const [activeImpactFilter, setActiveImpactFilter] = useState<"All" | "general" | "impactful">("All");
  const [stories, setStories] = useState<NewsStory[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedDimensions, setExpandedDimensions] = useState<Set<number>>(
    () => new Set([1, 2, 3]),
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const [showStory, setShowStory] = useState(false);

  const [interests, setInterests] = useState<Interest[]>([]);
  const [topics, setTopics] = useState<Interest[]>([]);
  const [categoryFocus, setCategoryFocus] = useState<Record<Interest, string[]>>(
    DEFAULT_CATEGORY_FOCUS,
  );
  const [readingAffinity, setReadingAffinity] = useState<Record<string, number>>(
    {},
  );
  const [hasHydrated, setHasHydrated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [feedStats, setFeedStats] = useState<{
    verifiedCount: number;
    corroboratedCount: number;
    filteredOutCount: number;
    windowDays: number;
  } | null>(null);
  const [newStories, setNewStories] = useState(0);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [visibleStoryCount, setVisibleStoryCount] = useState(24);
  const seenIds = useRef<Set<string> | null>(null);

  const refreshNews = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/news", {
        cache: "no-store",
        signal,
      });
      if (!response.ok) {
        throw new Error(`News feed returned HTTP ${response.status}`);
      }

      const result = (await response.json()) as {
        articles: NewsStory[];
        stats: {
          verifiedCount: number;
          corroboratedCount: number;
          filteredOutCount: number;
          windowDays: number;
        };
        refreshedAt: string;
      };
      const incomingIds = new Set(result.articles.map((story) => story.id));
      if (seenIds.current) {
        const freshCount = [...incomingIds].filter(
          (id) => !seenIds.current?.has(id),
        ).length;
        if (freshCount > 0) setNewStories((count) => count + freshCount);
      }
      seenIds.current = new Set([
        ...(seenIds.current ?? []),
        ...incomingIds,
      ]);

      setStories(result.articles);
      setFeedStats(result.stats);
      setLastUpdated(result.refreshedAt);
      setFeedError(null);
      setSelectedId((current) =>
        current && incomingIds.has(current)
          ? current
          : (result.articles[0]?.id ?? null),
      );
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setFeedError(
        error instanceof Error ? error.message : "Unable to load news.",
      );
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void refreshNews(controller.signal);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshNews();
      }
    }, 5 * 60 * 1000);
    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [refreshNews]);

  useEffect(() => {
    try {
      const rawInterests = window.localStorage.getItem(INTERESTS_KEY);
      if (rawInterests) {
        const parsed = JSON.parse(rawInterests);
        if (
          Array.isArray(parsed) &&
          parsed.every((x): x is Interest => x === "AI" || x === "Technology")
        ) {
          setInterests(parsed);
        }
      }

      const rawTopics = window.localStorage.getItem(TOPICS_KEY);
      if (rawTopics) {
        const parsed = JSON.parse(rawTopics);
        if (
          Array.isArray(parsed) &&
          parsed.every((x): x is Interest => x === "AI" || x === "Technology")
        ) {
          setTopics(parsed);
        }
      }

      const rawFocus = window.localStorage.getItem(CATEGORY_FOCUS_KEY);
      if (rawFocus) {
        const parsed = JSON.parse(rawFocus) as Partial<Record<Interest, string[]>>;
        setCategoryFocus({
          AI: Array.isArray(parsed?.AI) ? parsed.AI : [],
          Technology: Array.isArray(parsed?.Technology) ? parsed.Technology : [],
        });
      }

      const rawAffinity = window.localStorage.getItem(AFFINITY_KEY);
      if (rawAffinity) {
        const parsed = JSON.parse(rawAffinity) as Record<string, number>;
        if (parsed && typeof parsed === "object") {
          setReadingAffinity(parsed);
        }
      }
    } catch {
      // localStorage may be disabled; in-memory state still works.
    }

    setHasHydrated(true);
  }, []);

  const filteredStories = useMemo(
    () => {
      let result = activeFilter === "All"
        ? stories
        : stories.filter((story) => story.categories.includes(activeFilter));

      if (activeImpactFilter !== "All") {
        result = result.filter((story) => story.impactType === activeImpactFilter);
      }
      return result;
    },
    [activeFilter, activeImpactFilter, stories],
  );

  const preferences = useMemo(
    () => [...new Set([...interests, ...topics])],
    [interests, topics],
  );

  const activeFocusTags = useMemo(() => {
    if (activeFilter === "All") {
      return [...new Set([...categoryFocus.AI, ...categoryFocus.Technology])];
    }
    return categoryFocus[activeFilter] ?? [];
  }, [activeFilter, categoryFocus]);

  const availableFocusOptions = useMemo(() => {
    if (activeFilter === "All") {
      return [
        ...CATEGORY_FOCUS_OPTIONS.AI,
        ...CATEGORY_FOCUS_OPTIONS.Technology,
      ];
    }
    return CATEGORY_FOCUS_OPTIONS[activeFilter];
  }, [activeFilter]);

  const personalizedStories = useMemo(() => {
    const scoreStory = (story: NewsStory) => {
      let score = 0;
      for (const preference of preferences) {
        if (story.categories.includes(preference)) score += 3;
      }
      for (const tag of story.focusTags ?? []) {
        if (activeFocusTags.includes(tag)) score += 6;
        score += Math.min(4, readingAffinity[tag] ?? 0);
      }
      if (story.verification?.status === "corroborated") score += 2;
      if (story.verification?.status === "fact-checked") score += 2;
      return score;
    };

    return [...filteredStories].sort((left, right) => {
      const scoreDiff = scoreStory(right) - scoreStory(left);
      if (scoreDiff !== 0) return scoreDiff;
      return new Date(right.date).getTime() - new Date(left.date).getTime();
    });
  }, [activeFocusTags, filteredStories, preferences, readingAffinity]);

  const searchedStories = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return personalizedStories.filter(
      (story) =>
        !query ||
        `${story.headline} ${story.teaserHeadline ?? ""} ${story.summary} ${story.source} ${story.categories.join(" ")} ${(story.focusTags ?? []).join(" ")}`
          .toLowerCase()
          .includes(query),
    );
  }, [personalizedStories, searchText]);

  const featuredStory = searchedStories[0] ?? null;
  const remainingStories = featuredStory
    ? searchedStories.slice(1)
    : searchedStories;
  const latestStories = featuredStory ? remainingStories.slice(0, 2) : [];
  const feedStories = remainingStories.slice(latestStories.length);
  const visibleStories = feedStories.slice(0, visibleStoryCount);
  const selectedStory =
    searchedStories.find((story) => story.id === selectedId) ?? null;

  const toggleDimension = useCallback((index: number) => {
    setExpandedDimensions((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }, []);

  const handleSelectStory = useCallback(
    (id: string) => {
      const target = stories.find((s) => s.id === id);
      if (target?.focusTags?.length) {
        setReadingAffinity((prev) => {
          const next = { ...prev };
          for (const tag of target.focusTags ?? []) {
            next[tag] = (next[tag] ?? 0) + 1;
          }
          try {
            window.localStorage.setItem(AFFINITY_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      }
      setSelectedId(id);
      setExpandedDimensions(new Set([1, 2, 3]));
      setShowStory(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [stories],
  );

  const handleSaveInterests = useCallback((next: Interest[]) => {
    setInterests(next);
  }, []);

  const handleSaveCategoryFocus = useCallback(
    (next: Record<Interest, string[]>) => {
      setCategoryFocus(next);
      try {
        window.localStorage.setItem(CATEGORY_FOCUS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
    },
    [],
  );

  const handleToggleFocusTag = useCallback(
    (tag: string) => {
      const targetCategory: Interest = CATEGORY_FOCUS_OPTIONS.AI.includes(tag)
        ? "AI"
        : "Technology";
      const existing = categoryFocus[targetCategory] ?? [];
      const nextTags = existing.includes(tag)
        ? existing.filter((t) => t !== tag)
        : [...existing, tag];
      handleSaveCategoryFocus({
        ...categoryFocus,
        [targetCategory]: nextTags,
      });
      setVisibleStoryCount(24);
    },
    [categoryFocus, handleSaveCategoryFocus],
  );

  const handleTopicsChange = useCallback((next: Interest[]) => {
    setTopics(next);
    try {
      window.localStorage.setItem(TOPICS_KEY, JSON.stringify(next));
    } catch {
      // Ignore unavailable localStorage.
    }
  }, []);

  const handleBackToFeed = useCallback(() => {
    setShowStory(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <>
      <OpeningAnimation />
      <div className="newsx-shell">
        <Header
          onOpenProfile={() => setProfileOpen(true)}
          selectedInterestCount={hasHydrated ? interests.length : 0}
          selectedTopics={topics}
          onTopicsChange={handleTopicsChange}
        />

        <MotionRoll stories={stories} />

        <main
          id="main"
          className="newsx-page mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
        >
        {!showStory ? (
          <>
            <div className="newsx-edition-row mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="newsx-overline text-[10px] font-semibold uppercase tracking-[0.2em] text-brand">
                  AI + Technology / Weekly edition
                </p>
                <h1 className="mt-1 font-editorial text-2xl font-medium leading-tight tracking-tight text-ink sm:text-3xl">
                  The signal, in focus.
                </h1>
              </div>
              <p className="text-xs text-muted">
                Verified reporting · Past seven days · Deduplicated &amp; fact-checked
              </p>
            </div>

            <section aria-label="News feed" className="min-w-0">
              <CategoryFilters
                active={activeFilter}
                onChange={(next) => {
                  setActiveFilter(next);
                  setVisibleStoryCount(24);
                }}
                counts={{
                  All: stories.length,
                  AI: stories.filter((story) => story.categories.includes("AI")).length,
                  Technology: stories.filter((story) => story.categories.includes("Technology")).length,
                }}
              />

              {/* General vs Impactful Filter Option */}
              <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-hairline pb-3">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  Impact Type:
                </span>
                {(["All", "impactful", "general"] as const).map((filterOpt) => {
                  const isActive = activeImpactFilter === filterOpt;
                  const label = filterOpt === "All" ? "All Impact" : filterOpt === "impactful" ? "Impactful" : "General";
                  const count = filterOpt === "All"
                    ? stories.filter((s) => activeFilter === "All" || s.categories.includes(activeFilter)).length
                    : stories.filter((s) => (activeFilter === "All" || s.categories.includes(activeFilter)) && s.impactType === filterOpt).length;
                  return (
                    <button
                      key={filterOpt}
                      type="button"
                      onClick={() => {
                        setActiveImpactFilter(filterOpt);
                        setVisibleStoryCount(24);
                      }}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-base capitalize",
                        isActive
                          ? "border-brand bg-brand text-white font-semibold"
                          : "border-line bg-surface text-muted hover:border-brand/50 hover:text-ink",
                      )}
                    >
                      {label} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Per-category personalization focus bar */}
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  Personalise {activeFilter === "All" ? "Feed" : activeFilter}:
                </span>
                {availableFocusOptions.map((tag) => {
                  const isOn = activeFocusTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleToggleFocusTag(tag)}
                      aria-pressed={isOn}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-xs font-medium transition-base",
                        isOn
                          ? "border-brand bg-brand text-white"
                          : "border-line bg-surface text-muted hover:border-brand/50 hover:text-ink",
                      )}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span className="font-semibold uppercase tracking-[0.14em]">
                  {activeFilter === "All" ? "All categories" : activeFilter}
                  {activeFocusTags.length > 0
                    ? ` · Prioritising ${activeFocusTags.join(", ")}`
                    : ""}
                </span>
                <div className="flex items-center gap-3">
                  {lastUpdated ? (
                    <time dateTime={lastUpdated}>
                      Checked {new Date(lastUpdated).toLocaleTimeString()}
                    </time>
                  ) : null}
                  <span className="tabular-nums">
                    {searchedStories.length}{" "}
                    {searchedStories.length === 1 ? "story" : "stories"}
                  </span>
                </div>
              </div>

              <label className="newsx-search mb-5 flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 shadow-card transition-base focus-within:border-brand/50 focus-within:ring-2 focus-within:ring-brand/10">
                <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <span className="sr-only">Search headlines, sources, and topics</span>
                <input
                  type="search"
                  value={searchText}
                  onChange={(event) => {
                    setSearchText(event.target.value);
                    setVisibleStoryCount(24);
                  }}
                  placeholder="Search headlines, sources, topics…"
                  className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
                />
                <kbd className="hidden rounded-md border border-line bg-surface-muted px-2 py-1 font-mono text-[10px] text-muted sm:inline">
                  VERIFIED
                </kbd>
              </label>

              {newStories > 0 ? (
                <div className="mb-3 flex items-center justify-between rounded-xl border border-brand/30 bg-brand-soft px-4 py-2 text-sm text-ink">
                  <span>{newStories} new verified {newStories === 1 ? "story" : "stories"} since the last check</span>
                  <button
                    type="button"
                    onClick={() => setNewStories(0)}
                    className="font-semibold text-brand hover:underline"
                  >
                    Dismiss
                  </button>
                </div>
              ) : null}

              {feedError ? (
                <p role="alert" className="mb-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {feedError}
                </p>
              ) : null}

              {feedStats ? (
                <p className="mb-4 text-xs leading-5 text-muted">
                  {feedStats.verifiedCount} verified stories from the past{" "}
                  {feedStats.windowDays} days ·{" "}
                  {feedStats.corroboratedCount} cross-corroborated across independent publishers ·{" "}
                  {feedStats.filteredOutCount} duplicate or unverified items filtered out.
                </p>
              ) : null}

              {isLoading ? (
                <p role="status" className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-muted">
                  Verifying and fact-checking the past seven days of AI &amp; Technology news…
                </p>
              ) : null}

              {!isLoading && featuredStory ? (
                <div className="newsx-mosaic mt-4">
                  <article className="newsx-mosaic-tile newsx-mosaic-feature">
                    <button
                      type="button"
                      onClick={() => handleSelectStory(featuredStory.id)}
                      aria-label={`Read featured story: ${featuredStory.headline}`}
                      className="newsx-mosaic-feature-image block w-full overflow-hidden"
                    >
                      <SafeImage
                        src={featuredStory.image}
                        fallbackSrc={buildThumbnailUrl({
                          headline: featuredStory.headline,
                          category: featuredStory.categories[0] ?? "Technology",
                          focus: featuredStory.focusTags?.[0],
                          source: featuredStory.source,
                          sourceUrl: featuredStory.sourceUrl,
                          trustScore: featuredStory.verification?.trustScore,
                        })}
                        alt={featuredStory.imageAlt}
                        category={featuredStory.categories[0] ?? "Technology"}
                        aspectClass="h-full w-full"
                        className="newsx-mosaic-image h-full"
                      />
                    </button>
                    <div className="newsx-mosaic-feature-copy">
                      <div className="mb-3 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
                        <span className="text-brand">
                          {activeFocusTags.length > 0 ? "Personalised pick" : "Featured story"}
                        </span>
                        <span aria-hidden="true">/</span>
                        {featuredStory.categories.join(" · ")}
                        {featuredStory.verification ? (
                          <>
                            <span aria-hidden="true">/</span>
                            <span className="inline-flex items-center gap-1 text-brand">
                              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                              {featuredStory.verification.trustScore}% verified
                            </span>
                          </>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectStory(featuredStory.id)}
                        className="newsx-mosaic-feature-title block w-full text-left font-editorial text-ink transition-base hover:text-brand"
                      >
                        {featuredStory.teaserHeadline ?? featuredStory.headline}
                      </button>
                      <p className="mt-4 line-clamp-4 text-sm leading-6 text-muted">
                        {featuredStory.summary}
                      </p>
                      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                        <span className="font-semibold text-ink">
                          {featuredStory.source}
                        </span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={featuredStory.date}>
                          {new Date(featuredStory.date).toLocaleString(undefined, {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </time>
                        {featuredStory.corroboration &&
                        featuredStory.corroboration.publisherCount > 1 ? (
                          <span className="text-brand">
                            {featuredStory.corroboration.publisherCount} publishers
                          </span>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectStory(featuredStory.id)}
                        className="newsx-editorial-action mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.13em] text-ink transition-base hover:text-brand"
                      >
                        Read the story <span aria-hidden="true">↗</span>
                      </button>
                    </div>
                  </article>

                  {latestStories[0] ? (
                    <article className="newsx-mosaic-tile newsx-mosaic-middle">
                      <button
                        type="button"
                        onClick={() => handleSelectStory(latestStories[0].id)}
                        aria-label={`Read story: ${latestStories[0].headline}`}
                        className="newsx-mosaic-secondary-image block w-full overflow-hidden"
                      >
                        <SafeImage
                          src={latestStories[0].image}
                          fallbackSrc={buildThumbnailUrl({
                            headline: latestStories[0].headline,
                            category: latestStories[0].categories[0] ?? "Technology",
                            focus: latestStories[0].focusTags?.[0],
                            source: latestStories[0].source,
                            sourceUrl: latestStories[0].sourceUrl,
                            trustScore: latestStories[0].verification?.trustScore,
                          })}
                          alt={latestStories[0].imageAlt}
                          category={latestStories[0].categories[0] ?? "Technology"}
                          aspectClass="h-full w-full"
                          className="newsx-mosaic-image h-full"
                        />
                      </button>
                      <div className="newsx-mosaic-secondary-copy">
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                          {latestStories[0].source}
                          <span aria-hidden="true"> · </span>
                          {formatDate(latestStories[0].date)}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleSelectStory(latestStories[0].id)}
                          className="newsx-mosaic-secondary-title block w-full text-left font-editorial text-ink transition-base hover:text-brand"
                        >
                          {latestStories[0].headline}
                        </button>
                        <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted">
                          {latestStories[0].summary}
                        </p>
                      </div>
                    </article>
                  ) : null}

                  {latestStories[1] ? (
                    <article className="newsx-mosaic-tile newsx-mosaic-right newsx-mosaic-text">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
                          {latestStories[1].source}
                          <span aria-hidden="true"> · </span>
                          {formatDate(latestStories[1].date)}
                        </p>
                        {latestStories[1].corroboration ? (
                          <span className="text-brand" aria-label="Multiple publishers">
                            ↗
                          </span>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectStory(latestStories[1].id)}
                        className="newsx-mosaic-title text-left font-editorial text-ink transition-base hover:text-brand"
                      >
                        {latestStories[1].headline}
                      </button>
                      <p className="mt-3 line-clamp-4 text-xs leading-5 text-muted">
                        {latestStories[1].summary}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSelectStory(latestStories[1].id)}
                        className="newsx-editorial-action mt-auto inline-flex w-fit items-center gap-2 pt-4 text-[10px] font-bold uppercase tracking-[0.13em] text-ink transition-base hover:text-brand"
                      >
                        Open report <span aria-hidden="true">↗</span>
                      </button>
                    </article>
                  ) : null}

                  <aside className="newsx-mosaic-tile newsx-mosaic-pulse p-4 sm:p-5">
                    <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Verification snapshot
                    </p>
                    <h2 className="font-editorial text-xl leading-tight tracking-tight text-ink">
                      The week in AI and technology.
                    </h2>
                    <div className="mt-4 flex items-end gap-2">
                      <span className="newsx-pulse-number text-ink">
                        {searchedStories.length}
                      </span>
                      <span className="pb-1 text-xs text-muted">
                        verified stories (7-day window)
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
                      <span>
                        {feedStats?.corroboratedCount ?? 0} multi-publisher corroborated
                      </span>
                      <span>
                        {feedStats?.filteredOutCount ?? 0} duplicates &amp; unverified filtered
                      </span>
                    </div>
                  </aside>

                  <section
                    aria-label="Filter by category"
                    className="newsx-mosaic-categories grid grid-cols-2 gap-2"
                  >
                    {(["AI", "Technology"] as const).map((category) => {
                      const count = stories.filter((story) =>
                        story.categories.includes(category),
                      ).length;
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => {
                            setActiveFilter(category);
                            setVisibleStoryCount(24);
                          }}
                          aria-pressed={activeFilter === category}
                          className="newsx-mosaic-tile newsx-mosaic-category flex min-w-0 flex-col justify-between p-4 text-left transition-base sm:p-5"
                        >
                          <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
                            Explore
                          </span>
                          <span>
                            <span className="newsx-pulse-number block text-ink">
                              {count}
                            </span>
                            <span className="mt-1 block text-xs font-semibold uppercase tracking-[0.1em] text-ink">
                              {category}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </section>
                </div>
              ) : null}

              {!isLoading ? (
                <section aria-label="Latest news stories" className="mt-8">
                  <div className="newsx-feed-heading mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-hairline pb-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand">
                        {activeFilter === "All"
                          ? "The latest"
                          : `Personalised ${activeFilter}`}
                      </p>
                      <h2 className="mt-1 font-editorial text-2xl font-medium tracking-tight text-ink">
                        More to explore
                      </h2>
                    </div>
                    <span className="text-xs text-muted">
                      {feedStories.length} more verified reports
                    </span>
                  </div>
                  <NewsFeed
                    stories={visibleStories}
                    selectedId={selectedId}
                    onSelect={handleSelectStory}
                  />
                  {feedStories.length > visibleStories.length ? (
                    <div className="mt-6 flex flex-col items-center gap-2">
                      <p className="text-xs text-muted">
                        Showing {Math.min(visibleStoryCount, feedStories.length)} of{" "}
                        {feedStories.length} more stories
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleStoryCount((count) => count + 24)
                        }
                        className="rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink shadow-card transition-base hover:border-brand/50 hover:bg-surface-hover"
                      >
                        Load more stories
                      </button>
                    </div>
                  ) : null}
                </section>
              ) : null}
            </section>

            <footer className="mt-10 border-t border-hairline pt-5 text-xs text-muted">
              <p>
                Every report is screened through source-reputation checks,
                anti-clickbait NLP classification, and cross-publisher
                deduplication over a rolling 7-day window.
              </p>
              <p className="mt-1">
                Categories: {ALL_CATEGORIES.join(" · ")}. Choose category focus
                tags above or in Profile to personalise your feed.
              </p>
            </footer>
          </>
        ) : (
          <section aria-label="Selected story and NewsX analysis">
            <button
              type="button"
              onClick={handleBackToFeed}
              className="mb-5 inline-flex items-center gap-2 rounded-md border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition-base hover:border-brand/50 hover:bg-surface-hover"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to stories
            </button>

            {selectedStory ? (
              <div className="mx-auto w-full max-w-6xl space-y-7">
                <article
                  aria-labelledby="selected-story-title"
                  className="newsx-detail-card relative isolate min-w-0 overflow-hidden rounded-xl border border-line shadow-card"
                >
                  <SafeImage
                    src={selectedStory.image}
                    fallbackSrc={buildThumbnailUrl({
                      headline: selectedStory.headline,
                      category: selectedStory.categories[0] ?? "Technology",
                      focus: selectedStory.focusTags?.[0],
                      source: selectedStory.source,
                      sourceUrl: selectedStory.sourceUrl,
                      trustScore: selectedStory.verification?.trustScore,
                    })}
                    alt={selectedStory.imageAlt}
                    category={selectedStory.categories[0] ?? "Technology"}
                    aspectClass="aspect-[16/9]"
                    className="newsx-detail-image"
                  />
                  <div className="newsx-detail-content p-5 sm:p-8 lg:p-10">
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                      {selectedStory.categories.map((category) => (
                        <span
                          key={category}
                          className="rounded-full border border-brand/20 bg-brand-soft px-3 py-1 text-xs font-medium text-brand"
                        >
                          {category}
                        </span>
                      ))}
                      {selectedStory.verification ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Verified · {selectedStory.verification.trustScore}/100
                        </span>
                      ) : null}
                    </div>

                    <h1
                      id="selected-story-title"
                      className="max-w-4xl break-words font-editorial text-3xl font-medium leading-[1.08] tracking-tight text-ink sm:text-4xl lg:text-5xl"
                    >
                      {selectedStory.headline}
                    </h1>

                    <p className="mt-4 max-w-3xl text-base leading-7 text-muted sm:text-lg">
                      {selectedStory.summary}
                    </p>

                    <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-hairline pt-4 text-sm text-muted">
                      <p className="font-semibold text-ink">
                        {selectedStory.source}
                      </p>
                      <span aria-hidden="true">·</span>
                      <time dateTime={selectedStory.date}>
                        {formatDate(selectedStory.date)}
                      </time>
                    </div>

                    {selectedStory.corroboration ? (
                      <p className="mt-3 w-fit max-w-3xl rounded-lg border border-brand/20 bg-brand-soft p-3 text-sm leading-6 text-ink">
                        Corroborated across{" "}
                        <strong className="text-ink">
                          {selectedStory.corroboration.publisherCount} independent
                          publisher domains
                        </strong>
                        .
                      </p>
                    ) : null}

                    {selectedStory.sourceUrl ? (
                      <a
                        href={selectedStory.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="newsx-read-button mt-5 inline-flex w-fit rounded-md border border-brand/40 px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-brand transition-base hover:bg-brand hover:text-white"
                      >
                        Read original source
                      </a>
                    ) : null}
                  </div>
                </article>

                <NewsXPanel
                  story={selectedStory}
                  expandedDimensions={expandedDimensions}
                  onToggleDimension={toggleDimension}
                />
              </div>
            ) : (
              <p className="text-sm text-muted">
                No story selected. Return to the NewsBoxes grid.
              </p>
            )}
          </section>
        )}
        </main>
      </div>

      <ProfilePopover
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        selected={interests}
        onSave={handleSaveInterests}
        categoryFocus={categoryFocus}
        onSaveCategoryFocus={handleSaveCategoryFocus}
      />
    </>
  );
}
