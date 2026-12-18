import { createHash } from "node:crypto";
import {
  headlineSimilarity,
  verifyAndFilterStories,
} from "@/lib/fact-check";
import {
  buildStoryTemplateAnalysis,
  extractFocusTags,
} from "@/lib/story-template";
import { buildThumbnailUrl } from "@/lib/utils";
import type {
  Category,
  NewsSource,
  NewsStory,
} from "@/types/news";

interface InternalCandidate {
  story: NewsStory;
  providerTags: Set<string>;
}

interface NormalizedArticle {
  title: string;
  description: string;
  source: string;
  url: string;
  image?: string;
  publishedAt: string;
  categories?: Category[];
}

export interface LiveNewsResponse {
  articles: NewsStory[];
  stats: {
    verifiedCount: number;
    corroboratedCount: number;
    filteredOutCount: number;
    windowDays: number;
  };
  refreshedAt: string;
}

const CATEGORY_RULES: Array<{ category: Category; pattern: RegExp }> = [
  {
    category: "AI",
    pattern:
      /\b(ai|artificial intelligence|machine learning|deep learning|neural network|llm|large language model|chatgpt|openai|anthropic|claude|gemini|generative ai|language model|foundation model|ai agent|agentic|diffusion model|multimodal)\b/i,
  },
  {
    category: "Technology",
    pattern:
      /\b(technology|tech|software|cybersecurity|ransomware|malware|robotics|semiconductor|cloud computing|chip|gpu|cpu|smartphone|computer|developer|open[- ]source|linux|quantum|browser|api|internet|digital|app|platform|spacecraft|rocket|satellite|ev|battery)\b/i,
  },
];

// Exclude non-tech / off-sector clutter if it lacks strong AI/Tech substance
const OFF_SECTOR_EXCLUSION =
  /\b(celebrity|horoscope|zodiac|reality tv|kardashian|gossip|recipe|cooking show|lottery|nfl|nba|fifa|premier league|cricket match|box office)\b/i;

const NEWS_QUERY =
  '"artificial intelligence" OR technology OR software OR cybersecurity OR robotics OR semiconductor OR cloud';
const PROVIDER_TIMEOUT_MS = 8_500;
const WEEK_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const CACHE_TTL_MS = 60_000;

let cachedResult: { expiresAt: number; payload: LiveNewsResponse } | null = null;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function safeUrl(value: unknown): string | undefined {
  const candidate = text(value);
  if (!candidate) return undefined;

  try {
    const url = new URL(candidate);
    if (
      url.protocol !== "https:" ||
      url.hostname === "localhost" ||
      url.hostname.endsWith(".localhost") ||
      url.hostname.endsWith(".local") ||
      /^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname)
    ) {
      return undefined;
    }
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (
        key.toLowerCase().startsWith("utm_") ||
        ["fbclid", "gclid", "mc_cid", "mc_eid"].includes(key.toLowerCase())
      ) {
        url.searchParams.delete(key);
      }
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

function dateOnly(value: string): string | null {
  const cleaned = value.replace(/^[A-Za-z]+,\s+/, "").trim();
  const parsed = new Date(cleaned || value);
  return (cleaned || value) && !Number.isNaN(parsed.getTime())
    ? parsed.toISOString()
    : null;
}

function weekDateRange(): { from: string; to: string; fromCompact: string; toCompact: string } {
  const to = new Date();
  const from = new Date(to.getTime() - WEEK_WINDOW_MS);
  const fromIso = from.toISOString().slice(0, 10);
  const toIso = to.toISOString().slice(0, 10);
  return {
    from: fromIso,
    to: toIso,
    fromCompact: fromIso.replace(/-/g, ""),
    toCompact: toIso.replace(/-/g, ""),
  };
}

function makeCandidate(
  article: NormalizedArticle,
  providerKey: string,
): InternalCandidate | null {
  const headline = article.title.trim();
  const sourceUrl = safeUrl(article.url);
  const publishedDate = dateOnly(article.publishedAt);
  const description = article.description.trim();
  const content = `${headline} ${description}`;

  if (OFF_SECTOR_EXCLUSION.test(content)) {
    return null;
  }

  const matchedCategories = CATEGORY_RULES.filter(({ pattern }) =>
    pattern.test(content),
  ).map(({ category }) => category);

  const categories = [
    ...new Set([
      ...(article.categories ?? []).filter(
        (c): c is Category => c === "AI" || c === "Technology",
      ),
      ...matchedCategories,
    ]),
  ].sort((left, right) => (left === "AI" ? -1 : right === "AI" ? 1 : 0));

  if (!headline || !sourceUrl || !publishedDate || categories.length === 0) {
    return null;
  }

  // Require explicit AI or Tech keyword match when a broad feed injects general stories
  if (matchedCategories.length === 0 && !(article.categories ?? []).length) {
    return null;
  }

  const source =
    article.source.trim() || new URL(sourceUrl).hostname.replace(/^www\./, "");
  const summary =
    description ||
    `${source} published this ${categories.join(" & ")} update. Open the linked report for complete coverage.`;
  const image = safeUrl(article.image) ?? "";
  const focusTags = extractFocusTags(headline, summary, categories);
  const teaserHeadline = categories.includes("AI")
    ? `AI, unpacked: ${headline}`
    : `Tech, decoded: ${headline}`;
  const id = createHash("sha256")
    .update(sourceUrl || headline.toLowerCase())
    .digest("hex")
    .slice(0, 20);

  const story: NewsStory = {
    id,
    headline,
    teaserHeadline,
    categories,
    focusTags,
    source,
    date: publishedDate,
    summary,
    image,
    imageAlt: image
      ? `${categories[0]} news photography for ${headline}`
      : `${categories[0]} editorial visual for ${headline}`,
    sourceUrl,
    sources: [{ name: source, url: sourceUrl }],
    coverage: "single-publisher",
    analysis: buildStoryTemplateAnalysis({
      headline,
      summary,
      source,
      categories,
    }),
  };

  return {
    story,
    providerTags: new Set([providerKey]),
  };
}

function deduplicateCandidates(candidates: InternalCandidate[]): NewsStory[] {
  const merged: InternalCandidate[] = [];

  for (const candidate of candidates) {
    const incoming = candidate.story;
    const match = merged.find(({ story: existing }) => {
      const sameUrl = incoming.sourceUrl === existing.sourceUrl;
      const hoursApart =
        Math.abs(
          new Date(incoming.date).getTime() - new Date(existing.date).getTime(),
        ) / 3_600_000;
      return (
        sameUrl ||
        (hoursApart <= 72 &&
          headlineSimilarity(incoming.headline, existing.headline) >= 0.65)
      );
    });

    if (!match) {
      merged.push(candidate);
      continue;
    }

    for (const tag of candidate.providerTags) {
      match.providerTags.add(tag);
    }

    const sources = new Map<string, NewsSource>();
    for (const source of [
      ...(match.story.sources ?? []),
      ...(incoming.sources ?? []),
    ]) {
      const url = safeUrl(source.url);
      if (url) {
        sources.set(new URL(url).hostname.replace(/^www\./, ""), source);
      }
    }
    match.story.sources = [...sources.values()];
    match.story.categories = [
      ...new Set([...match.story.categories, ...incoming.categories]),
    ].sort((a, b) => (a === "AI" ? -1 : b === "AI" ? 1 : 0));
    match.story.focusTags = [
      ...new Set([
        ...(match.story.focusTags ?? []),
        ...(incoming.focusTags ?? []),
      ]),
    ];

    const providerCount = match.providerTags.size;
    const publisherCount = match.story.sources.length;
    match.story.coverage =
      providerCount > 1 || publisherCount > 1
        ? "multiple-publishers"
        : "single-publisher";
    if (publisherCount > 1) {
      match.story.corroboration = { providerCount, publisherCount };
    }

    // Prefer richer summary, valid image, and latest timestamp
    if (!match.story.image && incoming.image) {
      match.story.image = incoming.image;
      match.story.imageAlt = incoming.imageAlt;
    }
    if (
      incoming.summary.length > match.story.summary.length ||
      new Date(incoming.date).getTime() > new Date(match.story.date).getTime()
    ) {
      if (new Date(incoming.date).getTime() > new Date(match.story.date).getTime()) {
        match.story.date = incoming.date;
      }
      if (incoming.summary.length > match.story.summary.length) {
        match.story.summary = incoming.summary;
        match.story.analysis = buildStoryTemplateAnalysis({
          headline: match.story.headline,
          summary: incoming.summary,
          source: match.story.source,
          categories: match.story.categories,
        });
      }
    }
  }

  return merged
    .map((item) => item.story)
    .sort(
      (left, right) =>
        new Date(right.date).getTime() - new Date(left.date).getTime(),
    );
}

async function requestJson(
  url: string,
  init?: RequestInit,
): Promise<unknown> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

function xmlText(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(parseInt(code, 16)),
    )
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code)),
    )
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function xmlRawValue(block: string, tag: string): string {
  const escapedTag = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = block.match(
    new RegExp(`<${escapedTag}\\b[^>]*>([\\s\\S]*?)<\\/${escapedTag}\\s*>`, "i"),
  );
  return match ? match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1") : "";
}

function xmlValue(block: string, tag: string): string {
  return xmlText(xmlRawValue(block, tag));
}

function xmlAttribute(block: string, tag: string, attribute: string): string {
  const escapedTag = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const escapedAttribute = attribute.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = block.match(
    new RegExp(
      `<${escapedTag}\\b[^>]*\\b${escapedAttribute}=["']([^"']+)["'][^>]*>`,
      "i",
    ),
  );
  return match ? xmlText(match[1]) : "";
}

async function fetchFeed(
  feedUrl: string,
  source: string,
  categories: Category[],
): Promise<NormalizedArticle[]> {
  const response = await fetch(feedUrl, {
    cache: "no-store",
    headers: { "User-Agent": "NewsX/1.0 (AI & Tech news reader)" },
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const xml = await response.text();

  // RSS 2.0 <item>
  const rssItems = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item\s*>/gi)].map(
    ([, item]) => {
      const content = xmlRawValue(item, "content:encoded");
      const rawDescription = xmlRawValue(item, "description");
      const description = xmlText(rawDescription);
      const mediaImage =
        xmlAttribute(item, "media:content", "url") ||
        xmlAttribute(item, "media:thumbnail", "url") ||
        xmlAttribute(item, "enclosure", "url");
      const embeddedImage =
        content.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1] ??
        rawDescription.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
      return {
        title: xmlValue(item, "title"),
        description: description || xmlText(content),
        source,
        url: xmlValue(item, "link"),
        image: mediaImage || embeddedImage,
        publishedAt: xmlValue(item, "pubDate") || xmlValue(item, "dc:date"),
        categories,
      };
    },
  );

  if (rssItems.length > 0) {
    return rssItems.filter((a) => a.title && a.url && a.publishedAt);
  }

  // Atom <entry>
  const atomEntries = [
    ...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry\s*>/gi),
  ].map(([, entry]) => {
    const content = xmlRawValue(entry, "content");
    const summary = xmlRawValue(entry, "summary");
    const linkHref =
      xmlAttribute(entry, "link", "href") || xmlValue(entry, "link");
    const mediaImage =
      xmlAttribute(entry, "media:content", "url") ||
      xmlAttribute(entry, "media:thumbnail", "url");
    const embeddedImage =
      content.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1] ??
      summary.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
    return {
      title: xmlValue(entry, "title"),
      description: xmlText(summary) || xmlText(content),
      source,
      url: linkHref,
      image: mediaImage || embeddedImage,
      publishedAt: xmlValue(entry, "published") || xmlValue(entry, "updated"),
      categories,
    };
  });

  return atomEntries.filter((a) => a.title && a.url && a.publishedAt);
}

function records(value: unknown, key: string): Record<string, unknown>[] {
  if (!value || typeof value !== "object") return [];
  const result = (value as Record<string, unknown>)[key];
  return Array.isArray(result)
    ? result.filter(
        (item): item is Record<string, unknown> =>
          !!item && typeof item === "object",
      )
    : [];
}

async function runSource(
  providerKey: string,
  fetcher: () => Promise<NormalizedArticle[]>,
): Promise<InternalCandidate[]> {
  try {
    const articles = await fetcher();
    return articles
      .map((article) => makeCandidate(article, providerKey))
      .filter((item): item is InternalCandidate => item !== null);
  } catch {
    return [];
  }
}

async function runKeyedSource(
  providerKey: string,
  apiKey: string | undefined,
  fetcher: (key: string) => Promise<NormalizedArticle[]>,
): Promise<InternalCandidate[]> {
  if (!apiKey?.trim()) return [];
  return runSource(providerKey, () => fetcher(apiKey.trim()));
}

// --- No-key Public APIs (from public-apis & open publisher feeds) ---

async function fetchDataCube(): Promise<NormalizedArticle[]> {
  const weeks = await requestJson(
    "https://api-production-3ee5.up.railway.app/api/weeks",
  );
  const today = new Date().toISOString().slice(0, 10);
  const days = records(weeks, "weeks").flatMap((week) =>
    records(week, "days"),
  );
  const cutoff = new Date(Date.now() - WEEK_WINDOW_MS)
    .toISOString()
    .slice(0, 10);
  const periods = days
    .map((day) => text(day.id))
    .filter(
      (id) => /^\d{4}-\d{2}-\d{2}$/.test(id) && id >= cutoff && id <= today,
    )
    .sort();
  if (periods.length === 0) return [];

  const feeds = await Promise.all(
    periods.map((period) =>
      requestJson(
        `https://api-production-3ee5.up.railway.app/api/tech/${period}`,
      ).then((feed) => ({ period, feed })),
    ),
  );
  return feeds.flatMap(({ period, feed }) =>
    records(feed, "en").map((item) => ({
      title:
        text(item.content).split(/(?<=[.!?])\s/)[0]?.slice(0, 180) ||
        text(item.content),
      description: text(item.content),
      source: text(item.source),
      url: text(item.sourceUrl),
      publishedAt: text(item.timestamp) || period,
    })),
  );
}

async function fetchSpaceflightNews(): Promise<NormalizedArticle[]> {
  const cutoffIso = new Date(Date.now() - WEEK_WINDOW_MS).toISOString();
  const params = new URLSearchParams({
    limit: "25",
    published_at_gte: cutoffIso,
  });
  const data = await requestJson(
    `https://api.spaceflightnewsapi.net/v4/articles/?${params.toString()}`,
  );
  return records(data, "results").map((item) => ({
    title: text(item.title),
    description: text(item.summary),
    source: text(item.news_site),
    url: text(item.url),
    image: text(item.image_url),
    publishedAt: text(item.published_at),
  }));
}

async function fetchInshortsTech(): Promise<NormalizedArticle[]> {
  const data = await requestJson(
    "https://inshortsapi.vercel.app/news?category=technology",
  );
  return records(data, "data").map((item) => {
    const readMore = text(item.readMoreUrl);
    const dateStr = [text(item.date), text(item.time)].filter(Boolean).join(" ");
    let sourceHost = "Technology Desk";
    try {
      if (readMore) {
        sourceHost = new URL(readMore).hostname.replace(/^www\./, "");
      }
    } catch {
      // keep fallback
    }
    return {
      title: text(item.title),
      description: text(item.content),
      source: sourceHost,
      url: readMore || text(item.url),
      image: text(item.imageUrl),
      publishedAt: dateStr || new Date().toISOString(),
      categories: ["Technology"],
    };
  });
}

async function fetchHackerNewsTech(): Promise<NormalizedArticle[]> {
  const cutoffUnix = Math.floor((Date.now() - WEEK_WINDOW_MS) / 1000);
  const queries = ["artificial intelligence", "AI model", "software security"];
  const responses = await Promise.all(
    queries.map((q) =>
      requestJson(
        `https://hn.algolia.com/api/v1/search_by_date?tags=story&query=${encodeURIComponent(
          q,
        )}&numericFilters=created_at_i>${cutoffUnix},points>25&hitsPerPage=12`,
      ).catch(() => null),
    ),
  );
  return responses.flatMap((data) =>
    records(data, "hits").map((hit) => {
      const url = text(hit.url);
      let source = "Tech Publication";
      try {
        if (url) source = new URL(url).hostname.replace(/^www\./, "");
      } catch {
        // ignore
      }
      const points = typeof hit.points === "number" ? hit.points : 0;
      const comments = typeof hit.num_comments === "number" ? hit.num_comments : 0;
      return {
        title: text(hit.title),
        description: `${text(hit.title)}. Discussed across the engineering community (${points} upvotes, ${comments} technical comments).`,
        source,
        url,
        publishedAt: text(hit.created_at),
      };
    }),
  );
}

// --- Keyed Public APIs from public-apis ---

async function fetchGNews(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    q: NEWS_QUERY,
    lang: "en",
    max: "15",
    from: dates.from,
    to: dates.to,
  });
  const data = await requestJson(
    `https://gnews.io/api/v4/search?${params.toString()}`,
    { headers: { "X-Api-Key": apiKey } },
  );
  return records(data, "articles").map((item) => ({
    title: text(item.title),
    description: text(item.description),
    source: text((item.source as Record<string, unknown> | undefined)?.name),
    url: text(item.url),
    image: text(item.image),
    publishedAt: text(item.publishedAt),
  }));
}

async function fetchCurrents(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    keywords:
      "technology,artificial intelligence,software,cybersecurity,robotics",
    language: "en",
    page_size: "20",
    start_date: dates.from,
    end_date: dates.to,
  });
  const data = await requestJson(
    `https://api.currentsapi.services/v1/search?${params.toString()}`,
    { headers: { Authorization: `Bearer ${apiKey}` } },
  );
  return records(data, "news").map((item) => ({
    title: text(item.title),
    description: text(item.description),
    source: text(item.source),
    url: text(item.url),
    image: text(item.image),
    publishedAt: text(item.published),
  }));
}

async function fetchNewsData(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    apikey: apiKey,
    q: NEWS_QUERY,
    category: "technology",
    language: "en",
    from_date: dates.from,
    to_date: dates.to,
  });
  const data = await requestJson(
    `https://newsdata.io/api/2/news?${params.toString()}`,
  );
  return records(data, "results").map((item) => ({
    title: text(item.title),
    description: text(item.description),
    source: text(item.source_name) || text(item.source_id),
    url: text(item.link),
    image: text(item.image_url),
    publishedAt: text(item.pubDate),
  }));
}

async function fetchNewsApi(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    q: NEWS_QUERY,
    language: "en",
    sortBy: "publishedAt",
    pageSize: "20",
    from: dates.from,
    to: dates.to,
  });
  const data = await requestJson(
    `https://newsapi.org/v2/everything?${params.toString()}`,
    { headers: { "X-Api-Key": apiKey } },
  );
  return records(data, "articles").map((item) => ({
    title: text(item.title),
    description: text(item.description),
    source: text((item.source as Record<string, unknown> | undefined)?.name),
    url: text(item.url),
    image: text(item.urlToImage),
    publishedAt: text(item.publishedAt),
  }));
}

async function fetchMediastack(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    access_key: apiKey,
    keywords:
      "technology,artificial intelligence,software,cybersecurity,robotics",
    categories: "technology",
    languages: "en",
    sort: "published_desc",
    limit: "20",
    date: `${dates.from},${dates.to}`,
  });
  const data = await requestJson(
    `https://api.mediastack.com/v1/news?${params.toString()}`,
  );
  return records(data, "data").map((item) => ({
    title: text(item.title),
    description: text(item.description),
    source: text(item.source),
    url: text(item.url),
    image: text(item.image),
    publishedAt: text(item.published_at),
  }));
}

async function fetchGuardian(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    section: "technology",
    "show-fields": "trailText,thumbnail",
    "page-size": "20",
    "from-date": dates.from,
    "to-date": dates.to,
    "api-key": apiKey,
  });
  const data = (await requestJson(
    `https://content.guardianapis.com/search?${params.toString()}`,
  )) as { response?: { results?: Record<string, unknown>[] } };
  return (data.response?.results ?? []).map((item) => {
    const fields = (item.fields as Record<string, unknown> | undefined) ?? {};
    return {
      title: text(item.webTitle),
      description: xmlText(text(fields.trailText)),
      source: "The Guardian",
      url: text(item.webUrl),
      image: text(fields.thumbnail),
      publishedAt: text(item.webPublicationDate),
      categories: ["Technology"],
    };
  });
}

async function fetchNYT(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    q: "artificial intelligence technology",
    fq: 'section_name:("Technology")',
    begin_date: dates.fromCompact,
    end_date: dates.toCompact,
    sort: "newest",
    "api-key": apiKey,
  });
  const data = (await requestJson(
    `https://api.nytimes.com/svc/search/v2/articlesearch.json?${params.toString()}`,
  )) as { response?: { docs?: Record<string, unknown>[] } };
  return (data.response?.docs ?? []).map((doc) => {
    const headline = (doc.headline as Record<string, unknown> | undefined) ?? {};
    const multimedia = Array.isArray(doc.multimedia)
      ? (doc.multimedia[0] as Record<string, unknown> | undefined)
      : undefined;
    const imgPath = text(multimedia?.url);
    return {
      title: text(headline.main),
      description: text(doc.abstract) || text(doc.snippet),
      source: "The New York Times",
      url: text(doc.web_url),
      image: imgPath
        ? imgPath.startsWith("http")
          ? imgPath
          : `https://www.nytimes.com/${imgPath.replace(/^\/+/, "")}`
        : undefined,
      publishedAt: text(doc.pub_date),
      categories: ["Technology"],
    };
  });
}

async function fetchTheNewsApi(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    api_token: apiKey,
    categories: "tech",
    language: "en",
    published_after: dates.from,
    limit: "20",
  });
  const data = await requestJson(
    `https://api.thenewsapi.com/v1/news/all?${params.toString()}`,
  );
  return records(data, "data").map((item) => ({
    title: text(item.title),
    description: text(item.description) || text(item.snippet),
    source: text(item.source),
    url: text(item.url),
    image: text(item.image_url),
    publishedAt: text(item.published_at),
    categories: ["Technology"],
  }));
}

async function fetchNewsflash(apiKey: string): Promise<NormalizedArticle[]> {
  const data = await requestJson(
    `https://api.newsflash.sh/v1/events?category=technology&limit=20`,
    { headers: { Authorization: `Bearer ${apiKey}`, "X-Api-Key": apiKey } },
  );
  const items = records(data, "events").length
    ? records(data, "events")
    : records(data, "data");
  return items.map((item) => ({
    title: text(item.title) || text(item.headline),
    description: text(item.summary) || text(item.description),
    source: text(item.source) || "Newsflash Verified Event",
    url: text(item.url) || text(item.source_url),
    image: text(item.image_url) || text(item.image),
    publishedAt: text(item.published_at) || text(item.updated_at),
  }));
}

async function fetchNewsMesh(apiKey: string): Promise<NormalizedArticle[]> {
  const params = new URLSearchParams({
    apiKey,
    category: "technology",
    limit: "20",
  });
  const data = await requestJson(
    `https://api.newsmesh.co/v1/latest?${params.toString()}`,
  );
  const items = records(data, "data").length
    ? records(data, "data")
    : records(data, "articles");
  return items.map((item) => ({
    title: text(item.title),
    description: text(item.description) || text(item.summary),
    source: text(item.source),
    url: text(item.link) || text(item.url),
    image: text(item.media_url) || text(item.image),
    publishedAt: text(item.published_date) || text(item.publishedAt),
    categories: ["Technology"],
  }));
}

async function fetchScoopkit(apiKey: string): Promise<NormalizedArticle[]> {
  const data = await requestJson(
    `https://api.scoopkit.dev/v1/events?limit=20`,
    { headers: { Authorization: `Bearer ${apiKey}`, "X-Api-Key": apiKey } },
  );
  const items = records(data, "events").length
    ? records(data, "events")
    : records(data, "data");
  return items.map((item) => ({
    title: text(item.title) || text(item.headline),
    description: text(item.summary) || text(item.description),
    source: text(item.source) || "AI Industry Event",
    url: text(item.url) || text(item.source_url),
    image: text(item.image_url) || text(item.image),
    publishedAt: text(item.published_at) || text(item.date),
    categories: ["AI"],
  }));
}

async function fetchMarketAux(apiKey: string): Promise<NormalizedArticle[]> {
  const dates = weekDateRange();
  const params = new URLSearchParams({
    api_token: apiKey,
    industries: "Technology",
    language: "en",
    published_after: dates.from,
    limit: "20",
  });
  const data = await requestJson(
    `https://api.marketaux.com/v1/news/all?${params.toString()}`,
  );
  return records(data, "data").map((item) => ({
    title: text(item.title),
    description: text(item.description) || text(item.snippet),
    source: text(item.source),
    url: text(item.url),
    image: text(item.image_url),
    publishedAt: text(item.published_at),
    categories: ["Technology"],
  }));
}

async function fetchAssociatedPress(
  apiKey: string,
): Promise<NormalizedArticle[]> {
  const params = new URLSearchParams({
    q: 'technology OR "artificial intelligence"',
    page_size: "20",
  });
  const data = (await requestJson(
    `https://api.ap.org/media/v/content/search?${params.toString()}`,
    { headers: { "x-api-key": apiKey } },
  )) as { data?: { items?: Record<string, unknown>[] } };
  return (data.data?.items ?? []).map((entry) => {
    const item = (entry.item as Record<string, unknown> | undefined) ?? entry;
    return {
      title: text(item.headline) || text(item.title),
      description: text(item.description_summary) || text(item.abstract),
      source: "Associated Press",
      url: text(item.uri) || text(item.url),
      publishedAt: text(item.versioncreated) || text(item.firstcreated),
    };
  });
}

async function fetchDailyDev(apiKey: string): Promise<NormalizedArticle[]> {
  const data = (await requestJson("https://api.daily.dev/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      query: `query { page: feed(first: 20) { edges { node { id title url image createdAt source { name } } } } }`,
    }),
  })) as {
    data?: {
      page?: { edges?: Array<{ node?: Record<string, unknown> }> };
    };
  };
  return (data.data?.page?.edges ?? [])
    .map((edge) => edge.node)
    .filter((node): node is Record<string, unknown> => !!node)
    .map((node) => ({
      title: text(node.title),
      description: `${text(node.title)}. Curated developer and engineering coverage.`,
      source:
        text((node.source as Record<string, unknown> | undefined)?.name) ||
        "Developer Feed",
      url: text(node.url),
      image: text(node.image),
      publishedAt: text(node.createdAt),
      categories: ["Technology"],
    }));
}

async function fetchNewsXRapidApi(
  apiKey: string,
): Promise<NormalizedArticle[]> {
  const data = await requestJson(
    "https://newsx.p.rapidapi.com/search?q=artificial+intelligence+technology&limit=20",
    {
      headers: {
        "x-rapidapi-key": apiKey,
        "x-rapidapi-host": "newsx.p.rapidapi.com",
      },
    },
  );
  const items = records(data, "articles").length
    ? records(data, "articles")
    : records(data, "data");
  return items.map((item) => ({
    title: text(item.title),
    description: text(item.summary) || text(item.description),
    source: text(item.source),
    url: text(item.url),
    image: text(item.image) || text(item.image_url),
    publishedAt: text(item.published_at) || text(item.publishedAt),
  }));
}

export async function fetchLiveNews(): Promise<LiveNewsResponse> {
  if (cachedResult && Date.now() < cachedResult.expiresAt) {
    return cachedResult.payload;
  }

  const candidateBatches = await Promise.all([
    // Free / public no-key APIs & publisher feeds
    runSource("datacube", fetchDataCube),
    runSource("spaceflight", fetchSpaceflightNews),
    runSource("inshorts", fetchInshortsTech),
    runSource("hn", fetchHackerNewsTech),
    runSource("techcrunch", () =>
      fetchFeed("https://techcrunch.com/feed/", "TechCrunch", ["Technology"]),
    ),
    runSource("arstechnica", () =>
      fetchFeed(
        "https://feeds.arstechnica.com/arstechnica/index",
        "Ars Technica",
        [],
      ),
    ),
    runSource("bbc", () =>
      fetchFeed(
        "https://feeds.bbci.co.uk/news/technology/rss.xml",
        "BBC Technology",
        ["Technology"],
      ),
    ),
    runSource("mit-tech-review", () =>
      fetchFeed(
        "https://www.technologyreview.com/feed/",
        "MIT Technology Review",
        ["AI", "Technology"],
      ),
    ),
    runSource("theverge", () =>
      fetchFeed("https://www.theverge.com/rss/index.xml", "The Verge", [
        "Technology",
      ]),
    ),

    // Keyed public-apis providers
    runKeyedSource("gnews", process.env.GNEWS_API_KEY, fetchGNews),
    runKeyedSource("currents", process.env.CURRENTS_API_KEY, fetchCurrents),
    runKeyedSource("newsdata", process.env.NEWSDATA_API_KEY, fetchNewsData),
    runKeyedSource("newsapi", process.env.NEWSAPI_API_KEY, fetchNewsApi),
    runKeyedSource("mediastack", process.env.MEDIASTACK_API_KEY, fetchMediastack),
    runKeyedSource("guardian", process.env.GUARDIAN_API_KEY, fetchGuardian),
    runKeyedSource("nyt", process.env.NYT_API_KEY, fetchNYT),
    runKeyedSource("thenewsapi", process.env.THENEWSAPI_API_KEY, fetchTheNewsApi),
    runKeyedSource("newsflash", process.env.NEWSFLASH_API_KEY, fetchNewsflash),
    runKeyedSource("newsmesh", process.env.NEWSMESH_API_KEY, fetchNewsMesh),
    runKeyedSource("scoopkit", process.env.SCOOPKIT_API_KEY, fetchScoopkit),
    runKeyedSource("marketaux", process.env.MARKETAUX_API_KEY, fetchMarketAux),
    runKeyedSource("ap", process.env.AP_API_KEY, fetchAssociatedPress),
    runKeyedSource("dailydev", process.env.DAILYDEV_API_KEY, fetchDailyDev),
    runKeyedSource("newsx-rapid", process.env.NEWSX_RAPIDAPI_KEY, fetchNewsXRapidApi),
  ]);

  const now = Date.now();
  const cutoff = now - WEEK_WINDOW_MS;
  const maxFutureSkew = now + 18 * 60 * 60 * 1000; // allow timezone-ahead dates within same day

  const withinWeek = candidateBatches.flat().filter((candidate) => {
    const publishedAt = new Date(candidate.story.date).getTime();
    return (
      !Number.isNaN(publishedAt) &&
      publishedAt >= cutoff &&
      publishedAt <= maxFutureSkew
    );
  });

  const deduplicated = deduplicateCandidates(withinWeek);
  const duplicatesRemoved = Math.max(0, withinWeek.length - deduplicated.length);
  const verifiedBatch = await verifyAndFilterStories(deduplicated);

  const articlesWithImages = verifiedBatch.verified.map((story) => {
    if (story.image) return story;
    const generatedImage = buildThumbnailUrl({
      headline: story.headline,
      category: story.categories[0] ?? "Technology",
      focus: story.focusTags?.[0],
      source: story.source,
      sourceUrl: story.sourceUrl,
      trustScore: story.verification?.trustScore,
    });
    return {
      ...story,
      image: generatedImage,
      imageAlt: `${story.categories[0] ?? "Technology"} editorial thumbnail for ${story.headline}`,
    };
  });

  const payload: LiveNewsResponse = {
    articles: articlesWithImages,
    stats: {
      verifiedCount: articlesWithImages.length,
      corroboratedCount: verifiedBatch.corroboratedCount,
      filteredOutCount: duplicatesRemoved + verifiedBatch.rejectedCount,
      windowDays: 7,
    },
    refreshedAt: new Date().toISOString(),
  };

  if (payload.articles.length > 0) {
    cachedResult = {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    };
  }

  return payload;
}
