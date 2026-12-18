import type { NewsXAnalysis } from "@/types/news";

export interface GroqInferenceResult {
  impactType: "general" | "impactful";
  impactScore: number;
  sentiment: "Positive" | "Negative" | "Neutral" | "Mixed";
  urgency: "Low" | "Medium" | "High" | "Critical";
  hasValidDimensions: boolean;
  analysis?: NewsXAnalysis | null;
}

export async function analyzeNewsWithGroq(
  headline: string,
  summary: string,
  source: string,
): Promise<GroqInferenceResult | null> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const prompt = `You are a senior news intelligence and analytical AI model. Analyze the following news article after it has been verified for factual accuracy.
Your tasks:
1. Classify the impactType as either "impactful" (if it has significant industry-wide, economic, systemic, or technological consequences) or "general" (routine updates, minor announcements).
2. Generate an impactScore between 0 and 100.
3. Classify sentiment as "Positive", "Negative", "Neutral", or "Mixed".
4. Classify urgency as "Low", "Medium", "High", or "Critical".
5. Determine if it is possible to meaningfully and coherently divide the news into three specific analytical dimensions without making up facts:
   - "hitOnExisting" (What has changed / impact on existing status quo)
   - "newBreakthrough" (What is newly possible)
   - "whatCanIDo" (What can they learn or adapt / actionable takeaway)
   If the news is too brief, vague, or lacks enough substance to derive these 3 dimensions meaningfully, set "hasValidDimensions" to false. If meaningful conclusions can be derived, set "hasValidDimensions" to true and provide structured objects for each of the three dimensions.

Return a JSON object with this exact schema:
{
  "impactType": "impactful" | "general",
  "impactScore": number,
  "sentiment": "Positive" | "Negative" | "Neutral" | "Mixed",
  "urgency": "Low" | "Medium" | "High" | "Critical",
  "hasValidDimensions": boolean,
  "analysis": {
    "hitOnExisting": {
      "insight": "Short bold statement",
      "before": "Previous state",
      "now": "Current state",
      "example": "Example",
      "points": ["point 1"]
    },
    "newBreakthrough": {
      "insight": "Short bold statement",
      "before": "Previous limitation",
      "now": "New capability",
      "example": "Example",
      "points": ["point 1"]
    },
    "whatCanIDo": {
      "insight": "Short bold statement",
      "before": "Previous practice",
      "now": "Recommended practice",
      "example": "Action step",
      "points": ["point 1"]
    }
  } (or null if hasValidDimensions is false)
}

Article Headline: ${headline}
Article Source: ${source}
Article Summary: ${summary}

Return ONLY valid JSON. No markdown backticks outside JSON.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: "You are an expert news intelligence AI that outputs strict JSON." },
          { role: "user", content: prompt },
        ],
        temperature: 0.2,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const contentStr = data.choices?.[0]?.message?.content;
    if (!contentStr) return null;

    const parsed = JSON.parse(contentStr) as GroqInferenceResult;
    return {
      impactType: parsed.impactType === "impactful" ? "impactful" : "general",
      impactScore: typeof parsed.impactScore === "number" ? Math.max(0, Math.min(100, parsed.impactScore)) : 50,
      sentiment: ["Positive", "Negative", "Neutral", "Mixed"].includes(parsed.sentiment)
        ? parsed.sentiment
        : "Neutral",
      urgency: ["Low", "Medium", "High", "Critical"].includes(parsed.urgency)
        ? parsed.urgency
        : "Medium",
      hasValidDimensions: Boolean(parsed.hasValidDimensions),
      analysis: parsed.hasValidDimensions && parsed.analysis ? parsed.analysis : null,
    };
  } catch {
    return null;
  }
}
