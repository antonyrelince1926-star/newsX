import type { AnalysisSegment, NewsXAnalysis } from "@/types/news";

export interface GroqInferenceResult {
  impactType: "general" | "impactful";
  impactScore: number;
  sentiment: "Positive" | "Negative" | "Neutral" | "Mixed";
  urgency: "Low" | "Medium" | "High" | "Critical";
  hasValidDimensions: boolean;
  analysis?: Partial<NewsXAnalysis> | null;
}

const SENTIMENTS = ["Positive", "Negative", "Neutral", "Mixed"] as const;
const URGENCIES = ["Low", "Medium", "High", "Critical"] as const;

function cleanSegment(value: unknown): AnalysisSegment | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const insight = typeof raw.insight === "string" ? raw.insight.trim() : "";
  if (!insight) return undefined;
  const cleanText = (field: unknown) =>
    typeof field === "string" && field.trim() ? field.trim() : undefined;
  const before = cleanText(raw.before);
  const now = cleanText(raw.now);
  const example = cleanText(raw.example);
  const points = Array.isArray(raw.points)
    ? raw.points.filter((point): point is string => typeof point === "string" && !!point.trim()).map((point) => point.trim()).slice(0, 5)
    : undefined;
  return {
    insight,
    ...(points?.length ? { points } : {}),
    ...(before ? { before } : {}),
    ...(now ? { now } : {}),
    ...(example ? { example } : {}),
  };
}

export async function analyzeNewsWithGroq(
  headline: string,
  summary: string,
  source: string,
): Promise<GroqInferenceResult | null> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const prompt = `You are a rigorous news-impact analyst. Judge the significance of the reported event, not the credibility or popularity of its publisher.

CLASSIFICATION RULES
Classify as "impactful" only when the supplied reporting contains concrete evidence of at least one of these:
- a significant breakthrough that materially changes a technical or scientific capability;
- a meaningful change to how an industry, public system, or large group of people operates;
- a substantial real-world opportunity or solution to an important problem;
- a consequential legal, security, economic, infrastructure, or policy change with clear effects beyond one routine organization update.

Classify as "general" for routine product/company announcements, minor launches or updates, ordinary funding/company news without demonstrated wider consequences, incremental performance claims without meaningful evidence, event notices, statistics without important implications, and informative reporting that does not establish a substantial change.

Do NOT infer impact from publisher reputation, source tier, fact-check status, number of publishers, corroboration, recency, category (AI/technology), hype, novelty alone, or a large-sounding company name. A credible article can still be general. Do not assume future consequences. If evidence of meaningful impact is insufficient or ambiguous, choose "general".

INSIGHT RULES
Only produce insights for an "impactful" story. For each dimension independently, return null if the article does not contain enough evidence to support it. Do not invent missing details or use generic domain templates.
1. hitOnExisting / "What has changed": state the concrete difference from the previous situation. Do not merely restate the headline.
2. newBreakthrough / "What is newly possible": identify a new capability or opportunity actually enabled by this development. Do not claim a possibility that the reporting does not support.
3. whatCanIDo / "What can we learn or adapt": provide a practical lesson or action grounded in the reported development. Avoid generic advice that could fit any article.
Keep the three dimensions semantically distinct. Facts must come from the supplied article text. Clearly label any inference as an implication, and keep it modest. Do not fabricate numbers, dates, product capabilities, quotes, causes, comparisons, or examples. If only one or two dimensions are supportable, return only those dimensions and set the others to null.

Return ONLY a JSON object with this schema:
{
  "impactType": "general" | "impactful",
  "impactScore": 0,
  "sentiment": "Positive" | "Negative" | "Neutral" | "Mixed",
  "urgency": "Low" | "Medium" | "High" | "Critical",
  "hasValidDimensions": false,
  "analysis": {
    "hitOnExisting": null,
    "newBreakthrough": null,
    "whatCanIDo": null
  }
}
For a supported dimension, replace null with an object containing "insight", "before", "now", "example", and "points". Do not force all dimensions to be populated. For general stories, analysis MUST be null and hasValidDimensions MUST be false.

Article headline: ${headline}
Publisher: ${source}
Available article text/summary: ${summary}

Return valid JSON only.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: "You are a strict evidence-based news analyst. Output only valid JSON." },
          { role: "user", content: prompt },
        ],
        temperature: 0.1,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(12_000),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const contentStr = data.choices?.[0]?.message?.content;
    if (!contentStr) return null;

    const parsed = JSON.parse(contentStr) as Record<string, unknown>;
    const impactType = parsed.impactType === "impactful" ? "impactful" : "general";
    const rawAnalysis = parsed.analysis && typeof parsed.analysis === "object"
      ? parsed.analysis as Record<string, unknown>
      : {};
    const analysis: Partial<NewsXAnalysis> = impactType === "impactful"
      ? {
          hitOnExisting: cleanSegment(rawAnalysis.hitOnExisting),
          newBreakthrough: cleanSegment(rawAnalysis.newBreakthrough),
          whatCanIDo: cleanSegment(rawAnalysis.whatCanIDo),
        }
      : {};
    const hasValidDimensions = impactType === "impactful" &&
      Object.values(analysis).some(Boolean);

    return {
      impactType,
      impactScore: typeof parsed.impactScore === "number"
        ? Math.max(0, Math.min(100, parsed.impactScore))
        : 0,
      sentiment: SENTIMENTS.includes(parsed.sentiment as typeof SENTIMENTS[number])
        ? parsed.sentiment as GroqInferenceResult["sentiment"]
        : "Neutral",
      urgency: URGENCIES.includes(parsed.urgency as typeof URGENCIES[number])
        ? parsed.urgency as GroqInferenceResult["urgency"]
        : "Low",
      hasValidDimensions,
      analysis: hasValidDimensions ? analysis : null,
    };
  } catch {
    return null;
  }
}
