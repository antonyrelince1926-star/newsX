import { type ClassValue, clsx } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/**
 * Format a date as e.g. "October 14, 2026".
 * Falls back gracefully when the input is not a valid date.
 */
export function formatDate(input: string | Date): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return String(input);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Format a Date for the header clock, e.g. "Tue, Oct 14 2026 · 14:32".
 */
export function formatClock(d: Date): string {
  const datePart = d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timePart = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${datePart} · ${timePart}`;
}

export function buildThumbnailUrl(params: {
  headline: string;
  category: string;
  focus?: string;
  source: string;
  sourceUrl?: string;
  trustScore?: number;
}): string {
  let domain = "";
  try {
    if (params.sourceUrl) {
      domain = new URL(params.sourceUrl).hostname.replace(/^www\./, "");
    }
  } catch {
    domain = "";
  }

  const query = new URLSearchParams({
    title: params.headline.slice(0, 140),
    category: params.category,
    focus:
      params.focus ||
      (params.category === "AI" ? "Models & LLMs" : "Developer Platforms"),
    source: params.source.slice(0, 48),
    ...(domain ? { domain } : {}),
    ...(params.trustScore ? { score: String(params.trustScore) } : {}),
  });

  return `/api/thumbnail?${query.toString()}`;
}