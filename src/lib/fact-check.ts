import type { FactCheckMatch, NewsStory, NewsVerification } from "@/types/news";
import { analyzeNewsWithGroq } from "@/lib/groq-ml";
import { buildStoryTemplateAnalysis } from "@/lib/story-template";

const BLOCKED_DOMAINS = new Set([
  "theonion.com",
  "babylonbee.com",
  "clickhole.com",
  "worldnewsdailyreport.com",
  "naturalnews.com",
  "infowars.com",
  "beforeitsnews.com",
  "empirenews.net",
  "newslo.com",
  "huzlers.com",
  "nationalreport.net",
  "weeklyworldnews.com",
  "dailybuzzlive.com",
  "now8news.com",
  "waterfordwhispersnews.com",
  "thespoof.com",
  "der-postillon.com",
  "reductress.com",
]);

const PRIMARY_LAB_DOMAINS = new Set([
  "anthropic.com",
  "openai.com",
  "deepmind.google",
  "blog.google",
  "ai.meta.com",
  "about.fb.com",
  "microsoft.com",
  "blogs.microsoft.com",
  "nvidia.com",
  "blogs.nvidia.com",
  "huggingface.co",
  "github.blog",
  "nasa.gov",
  "esa.int",
  "aws.amazon.com",
  "cloud.google.com",
  "apple.com",
  "developer.apple.com",
  "research.ibm.com",
  "x.ai",
  "mistral.ai",
]);

const ESTABLISHED_PUBLISHER_DOMAINS = new Set([
  "reuters.com",
  "apnews.com",
  "bbc.com",
  "bbc.co.uk",
  "theguardian.com",
  "nytimes.com",
  "bloomberg.com",
  "ft.com",
  "wsj.com",
  "cnbc.com",
  "economist.com",
  "nature.com",
  "science.org",
  "ieee.org",
  "spectrum.ieee.org",
  "acm.org",
  "technologyreview.com",
  "npr.org",
  "pbs.org",
  "aa.com.tr",
]);

const TECH_PRESS_DOMAINS = new Set([
  "techcrunch.com",
  "arstechnica.com",
  "theverge.com",
  "wired.com",
  "venturebeat.com",
  "zdnet.com",
  "engadget.com",
  "theregister.com",
  "bleepingcomputer.com",
  "krebsonsecurity.com",
  "thehackernews.com",
  "9to5mac.com",
  "9to5google.com",
  "tomshardware.com",
  "anandtech.com",
  "semianalysis.com",
  "spacenews.com",
  "spaceflightnow.com",
  "nasaspaceflight.com",
  "techradar.com",
  "infoworld.com",
  "darkreading.com",
  "csoonline.com",
  "siliconangle.com",
  "techrepublic.com",
  "mit.edu",
  "stanford.edu",
  "berkeley.edu",
  "arxiv.org",
]);

const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "shrts.in",
]);

const CLICKBAIT_AND_FAKE_PATTERNS: Array<{ pattern: RegExp; weight: number; reason: string }> = [
  { pattern: /\b(you won'?t believe|shocking truth|share before (?:it'?s |this is )?deleted|they don'?t want you to know)\b/i, weight: 45, reason: "sensational clickbait phrasing" },
  { pattern: /\b(doctors hate|one weird trick|100% (?:proven|guaranteed)|miracle cure|secret leaked)\b/i, weight: 50, reason: "misinformation bait pattern" },
  { pattern: /\b(\[?satire\]?|\[?parody\]?|april fool'?s|fake news)\b/i, weight: 60, reason: "satire or parody marker" },
  { pattern: /\b(buy now|limited time offer|promo code|discount code|sponsored post|paid partnership)\b/i, weight: 40, reason: "promotional or spam content" },
  { pattern: /\b(illuminati|chemtrails|microchip vaccine|flat earth)\b/i, weight: 60, reason: "known conspiracy pattern" },
];

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "has",
  "have",
  "in",
  "is",
  "it",
  "its",
  "of",
  "on",
  "or",
  "that",
  "the",
  "to",
  "was",
  "were",
  "will",
  "with",
]);

function baseDomain(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/^www\./, "");
  const parts = clean.split(".");
  if (parts.length <= 2) return clean;
  const secondLevelSuffixes = new Set(["co", "com", "org", "gov", "ac", "edu"]);
  if (parts.length >= 3 && secondLevelSuffixes.has(parts[parts.length - 2])) {
    return parts.slice(-3).join(".");
  }
  return parts.slice(-2).join(".");
}

function domainMatches(hostname: string, registry: Set<string>): boolean {
  const clean = hostname.toLowerCase().replace(/^www\./, "");
  const root = baseDomain(clean);
  return registry.has(clean) || registry.has(root);
}

export function classifySourceTier(
  sourceUrl: string,
): {
  allowed: boolean;
  tier: NewsVerification["sourceTier"];
  baseScore: number;
  reason?: string;
} {
  try {
    const parsed = new URL(sourceUrl);
    const host = parsed.hostname.toLowerCase();

    if (host.startsWith("xn--")) {
      return {
        allowed: false,
        tier: "verified-feed",
        baseScore: 0,
        reason: "punycode domain rejected",
      };
    }

    if (domainMatches(host, BLOCKED_DOMAINS)) {
      return {
        allowed: false,
        tier: "verified-feed",
        baseScore: 0,
        reason: "blocked satire/unreliable domain",
      };
    }

    if (domainMatches(host, URL_SHORTENERS)) {
      return {
        allowed: false,
        tier: "verified-feed",
        baseScore: 0,
        reason: "unresolved shortened URL rejected",
      };
    }

    if (domainMatches(host, PRIMARY_LAB_DOMAINS)) {
      return { allowed: true, tier: "primary-lab", baseScore: 92 };
    }
    if (domainMatches(host, ESTABLISHED_PUBLISHER_DOMAINS)) {
      return { allowed: true, tier: "established-publisher", baseScore: 88 };
    }
    if (domainMatches(host, TECH_PRESS_DOMAINS)) {
      return { allowed: true, tier: "tech-press", baseScore: 84 };
    }

    return { allowed: true, tier: "verified-feed", baseScore: 74 };
  } catch {
    return {
      allowed: false,
      tier: "verified-feed",
      baseScore: 0,
      reason: "invalid URL",
    };
  }
}

export function runNlpCredibilityClassifier(
  headline: string,
  summary: string,
): {
  passed: boolean;
  nlpScore: number;
  flags: string[];
} {
  const combined = `${headline} ${summary}`.trim();
  let risk = 0;
  const flags: string[] = [];

  if (headline.trim().length < 12) {
    risk += 50;
    flags.push("headline too short");
  }

  const words = headline.trim().split(/\s+/).filter(Boolean);
  if (words.length < 3) {
    risk += 45;
    flags.push("insufficient headline context");
  }

  const uppercaseWords = words.filter(
    (w) => w.length >= 3 && w === w.toUpperCase() && /[A-Z]/.test(w),
  );
  if (words.length >= 5 && uppercaseWords.length / words.length > 0.4) {
    risk += 25;
    flags.push("excessive all-caps style");
  }

  if (/[!?]{2,}/.test(headline)) {
    risk += 25;
    flags.push("sensational punctuation");
  }

  for (const rule of CLICKBAIT_AND_FAKE_PATTERNS) {
    if (rule.pattern.test(combined)) {
      risk += rule.weight;
      flags.push(rule.reason);
    }
  }

  // Check if summary is meaningfully grounded when present
  const cleanSummary = summary.trim();
  if (
    cleanSummary.length > 0 &&
    cleanSummary.length < 40 &&
    !/publisher feed/i.test(cleanSummary)
  ) {
    const headlineTokens = new Set(
      headline
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .split(/\s+/)
        .filter((w) => w.length > 2 && !STOP_WORDS.has(w)),
    );
    const summaryTokens = new Set(
      cleanSummary
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .split(/\s+/)
        .filter((w) => w.length > 2 && !STOP_WORDS.has(w)),
    );
    const overlap = [...headlineTokens].filter((t) => summaryTokens.has(t)).length;
    if (headlineTokens.size >= 4 && summaryTokens.size >= 4 && overlap === 0) {
      risk += 18;
      flags.push("low headline-summary coherence");
    }
  }

  const nlpScore = Math.max(0, Math.min(100, 100 - risk));
  return {
    passed: risk < 40,
    nlpScore,
    flags,
  };
}

function normalizeHeadlineWords(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word));
}

export function headlineSimilarity(left: string, right: string): number {
  const wordsA = normalizeHeadlineWords(left);
  const wordsB = normalizeHeadlineWords(right);
  const a = new Set(wordsA);
  const b = new Set(wordsB);
  if (!a.size || !b.size) return 0;

  const unigramIntersection = [...a].filter((w) => b.has(w)).length;
  const jaccard = unigramIntersection / (a.size + b.size - unigramIntersection);

  // Bigram overlap boosts detection of reworded duplicate headlines
  const bigramsA = new Set(
    wordsA.slice(0, -1).map((w, i) => `${w} ${wordsA[i + 1]}`),
  );
  const bigramsB = new Set(
    wordsB.slice(0, -1).map((w, i) => `${w} ${wordsB[i + 1]}`),
  );
  if (bigramsA.size > 0 && bigramsB.size > 0) {
    const bigramIntersection = [...bigramsA].filter((bg) => bigramsB.has(bg)).length;
    const bigramJaccard =
      bigramIntersection / (bigramsA.size + bigramsB.size - bigramIntersection);
    return Math.max(jaccard, bigramJaccard * 1.15);
  }

  return jaccard;
}

const DEBUNK_RATING_PATTERN =
  /\b(false|fake|pants on fire|fabricated|misleading|altered|hoax|incorrect|debunked|unfounded)\b/i;

async function queryGoogleFactCheck(
  headline: string,
  apiKey: string,
): Promise<{
  debunked: boolean;
  matches: FactCheckMatch[];
}> {
  try {
    const query = normalizeHeadlineWords(headline).slice(0, 7).join(" ");
    if (!query) return { debunked: false, matches: [] };
    const params = new URLSearchParams({
      query,
      languageCode: "en",
      pageSize: "3",
      key: apiKey,
    });
    const res = await fetch(
      `https://factchecktools.googleapis.com/v1alpha1/claims:search?${params.toString()}`,
      { cache: "no-store", signal: AbortSignal.timeout(3_500) },
    );
    if (!res.ok) return { debunked: false, matches: [] };
    const data = (await res.json()) as {
      claims?: Array<{
        text?: string;
        claimReview?: Array<{
          publisher?: { name?: string };
          textualRating?: string;
          url?: string;
        }>;
      }>;
    };
    const matches: FactCheckMatch[] = [];
    let debunked = false;
    for (const claim of data.claims ?? []) {
      const claimText = claim.text ?? "";
      if (headlineSimilarity(headline, claimText) < 0.35) continue;
      for (const review of claim.claimReview ?? []) {
        const rating = review.textualRating ?? "";
        const publisher = review.publisher?.name ?? "Fact Checker";
        if (rating) {
          matches.push({
            claim: claimText,
            rating,
            publisher,
            url: review.url,
          });
          if (DEBUNK_RATING_PATTERN.test(rating)) {
            debunked = true;
          }
        }
      }
    }
    return { debunked, matches };
  } catch {
    return { debunked: false, matches: [] };
  }
}

async function queryExternalFactCheckService(
  story: NewsStory,
  endpoint: string,
): Promise<{ debunked: boolean; note?: string }> {
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        claim: story.headline,
        text: story.summary,
        url: story.sourceUrl,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(3_500),
    });
    if (!res.ok) return { debunked: false };
    const payload = (await res.json()) as {
      verdict?: string;
      label?: string;
      is_fake?: boolean;
      factual?: boolean;
    };
    const verdictText = `${payload.verdict ?? ""} ${payload.label ?? ""}`.trim();
    const debunked =
      payload.is_fake === true ||
      payload.factual === false ||
      DEBUNK_RATING_PATTERN.test(verdictText);
    return { debunked, note: verdictText || undefined };
  } catch {
    return { debunked: false };
  }
}

export interface VerificationBatchResult {
  verified: NewsStory[];
  rejectedCount: number;
  corroboratedCount: number;
}

export async function verifyAndFilterStories(
  candidates: NewsStory[],
): Promise<VerificationBatchResult> {
  const googleFactCheckKey = process.env.GOOGLE_FACT_CHECK_API_KEY?.trim();
  const externalFactCheckUrl = process.env.FACT_CHECK_API_URL?.trim();

  const preliminary: Array<{
    story: NewsStory;
    tier: NewsVerification["sourceTier"];
    trustScore: number;
    checksPassed: string[];
  }> = [];

  let rejectedCount = 0;

  for (const story of candidates) {
    if (!story.sourceUrl) {
      rejectedCount += 1;
      continue;
    }

    const sourceCheck = classifySourceTier(story.sourceUrl);
    if (!sourceCheck.allowed) {
      rejectedCount += 1;
      continue;
    }

    const nlpCheck = runNlpCredibilityClassifier(story.headline, story.summary);
    if (!nlpCheck.passed) {
      rejectedCount += 1;
      continue;
    }

    const publisherCount = story.sources?.length ?? 1;
    const providerCount = story.corroboration?.providerCount ?? 1;
    const corroborationBoost =
      publisherCount > 1 ? Math.min(10, (publisherCount - 1) * 5) : 0;

    const trustScore = Math.min(
      99,
      Math.round(sourceCheck.baseScore * 0.65 + nlpCheck.nlpScore * 0.35 + corroborationBoost),
    );

    if (trustScore < 65) {
      rejectedCount += 1;
      continue;
    }

    const checksPassed = [
      "HTTPS & canonical publisher verification",
      "7-day freshness & AI/Tech scope check",
      "NLP pattern & anti-clickbait classifier",
      "Cross-feed duplicate elimination",
    ];
    if (publisherCount > 1 || providerCount > 1) {
      checksPassed.push(`Corroborated across ${publisherCount} publisher domains`);
    }

    preliminary.push({
      story,
      tier: sourceCheck.tier,
      trustScore,
      checksPassed,
    });
  }

  // Run external / Google Fact Check verification on the top 8 stories when configured
  const verified: NewsStory[] = [];
  let corroboratedCount = 0;

  const factCheckBudget = 8;
  const enrichedResults = await Promise.all(
    preliminary.map(async (item, index) => {
      if (index >= factCheckBudget || (!googleFactCheckKey && !externalFactCheckUrl)) {
        return { item, debunked: false, matches: [] as FactCheckMatch[] };
      }

      const [googleRes, externalRes] = await Promise.all([
        googleFactCheckKey
          ? queryGoogleFactCheck(item.story.headline, googleFactCheckKey)
          : Promise.resolve({ debunked: false, matches: [] as FactCheckMatch[] }),
        externalFactCheckUrl
          ? queryExternalFactCheckService(item.story, externalFactCheckUrl)
          : Promise.resolve({ debunked: false }),
      ]);

      return {
        item,
        debunked: googleRes.debunked || externalRes.debunked,
        matches: googleRes.matches,
      };
    }),
  );

  const fullyVerified = await Promise.all(
    enrichedResults
      .filter(({ debunked }) => !debunked)
      .map(async ({ item, matches }) => {
        const { story, tier, trustScore, checksPassed } = item;
        const publisherCount = story.sources?.length ?? 1;
        const isCorroborated = publisherCount > 1;
        if (isCorroborated) {
          corroboratedCount += 1;
        }

        const finalChecks = [...checksPassed];
        if (matches.length > 0) {
          finalChecks.push("Fact-check registry cross-reference");
        }

        const status: NewsVerification["status"] =
          matches.length > 0
            ? "fact-checked"
            : isCorroborated
              ? "corroborated"
              : "source-verified";

        const tierLabel =
          tier === "primary-lab"
            ? "Primary AI/tech organization"
            : tier === "established-publisher"
              ? "Established global news publisher"
              : tier === "tech-press"
                ? "Specialized technology publication"
                : "Verified publisher feed";

        story.verification = {
          status,
          trustScore,
          sourceTier: tier,
          checksPassed: finalChecks,
          summary: `${tierLabel} · Credibility score ${trustScore}/100${
            isCorroborated
              ? ` · Corroborated by ${publisherCount} independent publishers`
              : ""
          }`,
          ...(matches.length > 0 ? { factCheckMatches: matches } : {}),
        };

        const groqResult = await analyzeNewsWithGroq(story.headline, story.summary, story.source);
        if (groqResult) {
          story.impactType = groqResult.impactType;
          story.impactScore = groqResult.impactScore;
          story.sentiment = groqResult.sentiment;
          story.urgency = groqResult.urgency;
          story.analysis = groqResult.analysis;
        } else {
          story.impactType = trustScore >= 80 || isCorroborated ? "impactful" : "general";
          story.impactScore = trustScore;
          story.sentiment = "Neutral";
          story.urgency = trustScore >= 85 ? "High" : "Medium";
          story.analysis = buildStoryTemplateAnalysis({
            headline: story.headline,
            summary: story.summary,
            source: story.source,
            categories: story.categories,
          });
        }

        return story;
      })
  );

  // Note: For any debunked items, increment rejectedCount
  for (const { debunked } of enrichedResults) {
    if (debunked) {
      rejectedCount += 1;
    }
  }

  return {
    verified: fullyVerified,
    rejectedCount,
    corroboratedCount,
  };
}
