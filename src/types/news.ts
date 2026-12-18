export type Category = "AI" | "Technology";

export type Interest = "AI" | "Technology";

export const ALL_CATEGORIES: Interest[] = ["AI", "Technology"];

export const ALL_INTERESTS: Interest[] = ["AI", "Technology"];

export const CATEGORY_FOCUS_OPTIONS: Record<Interest, string[]> = {
  AI: [
    "Models & LLMs",
    "Agents & Coding",
    "AI Hardware",
    "Research",
    "Safety & Policy",
  ],
  Technology: [
    "Cybersecurity",
    "Cloud & Infra",
    "Chips & Silicon",
    "Robotics & Devices",
    "Developer Platforms",
  ],
};

/**
 * A single analytical segment: the three required text fields plus
 * a short, bold one-line insight that anchors the dimension.
 */
export interface AnalysisSegment {
  /** Short, attributed label for the following source-grounded points. */
  insight: string;
  /** Facts from the publisher feed, or clearly labeled verification checks. */
  points?: string[];
  /** Structured editorial comparison fields matching the NewsX template. */
  before?: string;
  now?: string;
  example?: string;
}

export interface NewsXAnalysis {
  hitOnExisting: AnalysisSegment;
  newBreakthrough: AnalysisSegment;
  whatCanIDo: AnalysisSegment;
}

export interface FactCheckMatch {
  claim: string;
  rating: string;
  publisher: string;
  url?: string;
}

export interface NewsVerification {
  status: "corroborated" | "fact-checked" | "source-verified";
  trustScore: number;
  sourceTier:
    | "primary-lab"
    | "established-publisher"
    | "tech-press"
    | "verified-feed";
  checksPassed: string[];
  summary: string;
  factCheckMatches?: FactCheckMatch[];
}

export interface NewsStory {
  id: string;
  headline: string;
  teaserHeadline?: string;
  categories: Category[];
  focusTags?: string[];
  source: string;
  /** ISO date string for the publication date. */
  date: string;
  summary: string;
  image: string;
  imageAlt: string;
  /** Optional link to the source. Only used when the source is verified. */
  sourceUrl?: string;
  sources?: NewsSource[];
  coverage?: "single-publisher" | "multiple-publishers";
  corroboration?: {
    providerCount: number;
    publisherCount: number;
  };
  verification?: NewsVerification;
  analysis?: Partial<NewsXAnalysis> | null;
  impactType?: "general" | "impactful";
  impactScore?: number;
  sentiment?: "Positive" | "Negative" | "Neutral" | "Mixed";
  urgency?: "Low" | "Medium" | "High" | "Critical";
}

export interface NewsSource {
  name: string;
  url: string;
}

export type CategoryFilter = "All" | Interest;