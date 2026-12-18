import type { Category, NewsStory } from "@/types/news";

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

function normalizeTokens(value: string): Set<string> {
  return new Set(
    value
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((word) => word && !STOP_WORDS.has(word)),
  );
}

function similarity(left: string, right: string): number {
  const a = normalizeTokens(left);
  const b = normalizeTokens(right);
  if (!a.size || !b.size) return 0;
  const intersection = [...a].filter((word) => b.has(word)).length;
  return intersection / (a.size + b.size - intersection);
}

export function extractFocusTags(
  title: string,
  summary: string,
  categories: Category[],
): string[] {
  const content = `${title} ${summary}`;
  const tags = new Set<string>();

  if (categories.includes("AI")) {
    if (
      /\b(llm|language model|gpt|claude|gemini|llama|mistral|foundation model|multimodal|reasoning model|chatbot|generative ai|openai|anthropic|deepmind)\b/i.test(
        content,
      )
    ) {
      tags.add("Models & LLMs");
    }
    if (
      /\b(agent|agentic|copilot|coding|code generation|workflow|orchestrat|autonomous task)\b/i.test(
        content,
      )
    ) {
      tags.add("Agents & Coding");
    }
    if (
      /\b(gpu|tpu|npu|nvidia|amd|chip|semiconductor|data cent(?:er|re)|compute|inference|cluster|silicon)\b/i.test(
        content,
      )
    ) {
      tags.add("AI Hardware");
    }
    if (
      /\b(research|paper|study|theorem|conjecture|benchmark|scientists?|lab|arxiv|breakthrough|training)\b/i.test(
        content,
      )
    ) {
      tags.add("Research");
    }
    if (
      /\b(safety|alignment|regulat|policy|act|law|copyright|governance|deepfake|watermar|ethics|ban|compliance|privacy)\b/i.test(
        content,
      )
    ) {
      tags.add("Safety & Policy");
    }
    if (![...tags].some((t) => ["Models & LLMs", "Agents & Coding", "AI Hardware", "Research", "Safety & Policy"].includes(t))) {
      tags.add("Models & LLMs");
    }
  }

  if (categories.includes("Technology")) {
    if (
      /\b(cyber|security|vulnerabilit|cve|breach|ransomware|malware|phishing|hack|zero[- ]day|encrypt|auth)\b/i.test(
        content,
      )
    ) {
      tags.add("Cybersecurity");
    }
    if (
      /\b(cloud|aws|azure|gcp|kubernetes|server|hosting|outage|infrastructure|network|5g|fiber|satellite)\b/i.test(
        content,
      )
    ) {
      tags.add("Cloud & Infra");
    }
    if (
      /\b(chip|semiconductor|silicon|processor|cpu|gpu|wafer|foundry|tsmc|intel|qualcomm|arm|battery|hardware)\b/i.test(
        content,
      )
    ) {
      tags.add("Chips & Silicon");
    }
    if (
      /\b(robot|robotics|drone|autonomous|wearable|smart glasses|headset|spatial|smartphone|device|ev|spaceflight|rocket|launch)\b/i.test(
        content,
      )
    ) {
      tags.add("Robotics & Devices");
    }
    if (
      /\b(developer|open[- ]source|sdk|api|framework|browser|linux|github|programming|software|app|platform)\b/i.test(
        content,
      )
    ) {
      tags.add("Developer Platforms");
    }
    if (tags.size === 0) {
      tags.add("Developer Platforms");
    }
  }

  return [...tags];
}

function distinctSummarySentences(summary: string, title: string): string[] {
  return summary
    .trim()
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => {
      if (sentence.length < 18) return false;
      return similarity(sentence, title) < 0.72;
    })
    .slice(0, 4);
}

interface DomainTemplate {
  focus: string;
  changedInsight: string;
  changedBefore: string;
  changedNow: string;
  possibleInsight: string;
  possibleBefore: string;
  possibleNow: string;
  adaptInsight: string;
  adaptBefore: string;
  adaptNow: string;
  adaptExample: (subject: string, source: string) => string;
}

function selectDomainTemplate(
  content: string,
  categories: Category[],
): DomainTemplate {
  if (
    /\b(vulnerabilit|cve|cyber[- ]attack|breach|ransomware|malware|hack|zero[- ]day|security incident|phishing)\b/i.test(
      content,
    )
  ) {
    return {
      focus: "security exposure and incident defense",
      changedInsight:
        "Security posture shifts from passive monitoring to immediate patch verification.",
      changedBefore:
        "Teams relied on scheduled patch cycles and perimeter alerts while assuming existing deployments were unaffected.",
      changedNow:
        "Reported vulnerabilities or active incidents require checking exposed versions, credentials, and telemetry immediately.",
      possibleInsight:
        "Proactive exposure triage can close attack paths before automated exploitation scales.",
      possibleBefore:
        "Incident response often started only after anomalous traffic or customer reports surfaced.",
      possibleNow:
        "Early advisories let defenders audit dependencies, tighten access controls, and isolate affected workloads.",
      adaptInsight:
        "Verify version exposure against the primary advisory before assuming safety.",
      adaptBefore:
        "Engineering teams treated external security headlines as background noise unless a vendor ticket arrived.",
      adaptNow:
        "Security-minded teams cross-reference advisories against their SBOM, cloud configs, and access logs the same day.",
      adaptExample: (subject, source) =>
        `Review the ${source} report on "${subject}" alongside your dependency inventory and vendor security bulletins. Confirm which product versions and configurations are actually in scope, apply stated mitigations, and rotate exposed tokens if applicable.`,
    };
  }

  if (
    /\b(agent|agentic|coding|copilot|ide|developer|open[- ]source|sdk|api|software)\b/i.test(
      content,
    )
  ) {
    return {
      focus: "software delivery and AI-assisted workflows",
      changedInsight:
        "Implementation speed rises while specification, review, and verification become the core bottleneck.",
      changedBefore:
        "Developers manually stitched together boilerplate, tests, and integrations step by step inside isolated tools.",
      changedNow:
        "Modern tooling and AI workflows shift engineering effort toward scoping requirements, reviewing diffs, and validating behavior.",
      possibleInsight:
        "Smaller teams can ship and maintain broader systems when routine execution is automated.",
      possibleBefore:
        "Shipping a full-stack feature or integration across APIs required significant coordination and specialist handoffs.",
      possibleNow:
        "Teams can prototype, test, and iterate faster while keeping humans focused on architecture, security, and edge cases.",
      adaptInsight:
        "Invest in clear specs, automated tests, and sandboxed pilots before adopting new tooling.",
      adaptBefore:
        "Teams evaluated developer tools solely on syntax autocomplete or isolated micro-benchmarks.",
      adaptNow:
        "High-leverage teams benchmark new tools against real repositories, test suites, latency, and review overhead.",
      adaptExample: (subject, source) =>
        `Take one scoped internal workflow related to "${subject}" (as covered by ${source}) and test it in a non-production branch with explicit acceptance criteria, error checks, and cost tracking before rolling it out broadly.`,
    };
  }

  if (
    /\b(chip|gpu|npu|semiconductor|silicon|nvidia|amd|tsmc|intel|compute|data cent(?:er|re)|cloud|server)\b/i.test(
      content,
    )
  ) {
    return {
      focus: "compute infrastructure, hardware supply, and operating economics",
      changedInsight:
        "Compute capacity and energy efficiency increasingly dictate what software products can scale profitably.",
      changedBefore:
        "Software roadmaps treated underlying cloud capacity, chip availability, and inference costs as predictable utilities.",
      changedNow:
        "Shifts in silicon architecture, supply chains, or cloud infrastructure directly reshape latency, pricing, and deployment options.",
      possibleInsight:
        "Improved hardware efficiency unlocks workloads that were previously too slow or expensive to run continuously.",
      possibleBefore:
        "High-compute models and real-time processing remained confined to centralized batch clusters.",
      possibleNow:
        "Teams can reconsider model sizing, edge vs. cloud placement, and multi-region capacity planning.",
      adaptInsight:
        "Track unit compute cost and hardware portability rather than locking into a single tier.",
      adaptBefore:
        "Architectures assumed a single static compute provider and fixed per-request margins.",
      adaptNow:
        "Pragmatic teams benchmark throughput-per-dollar across architectures and design workloads to tolerate hardware transitions.",
      adaptExample: (subject, source) =>
        `Using the ${source} report on "${subject}" as a signal, audit your current compute or cloud bottlenecks—measure latency, utilization, and unit cost—so you know whether hardware or hosting changes materially improve your margins.`,
    };
  }

  if (
    /\b(research|paper|study|theorem|conjecture|benchmark|scientists?|trial|breakthrough)\b/i.test(
      content,
    )
  ) {
    return {
      focus: "scientific/technical capability and independent reproducibility",
      changedInsight:
        "Research progress pushes the frontier, while real-world adoption hinges on replication and constraints.",
      changedBefore:
        "A capability was limited by theoretical bottlenecks, manual search, or narrow benchmark ceilings.",
      changedNow:
        "The reported study or benchmark signals a measurable jump in what automated or technical systems can tackle.",
      possibleInsight:
        "New methods can become building blocks for applied tools once independent teams reproduce the result.",
      possibleBefore:
        "Practitioners had to work around unsolved edge cases or wait years for lab prototypes to mature.",
      possibleNow:
        "Teams can monitor the underlying method, datasets, and failure modes to spot when it becomes production-ready.",
      adaptInsight:
        "Separate peer-reviewed evidence and reproducible baselines from early headline claims.",
      adaptBefore:
        "Teams either ignored lab announcements completely or adopted unverified benchmarks at face value.",
      adaptNow:
        "Rigorous practitioners read the primary methodology, check dataset leakage and cost, and test on representative tasks.",
      adaptExample: (subject, source) =>
        `Read the primary paper or technical note linked via ${source} for "${subject}". Note its evaluation baseline, limitations, and whether independent teams have replicated the claim before building product assumptions around it.`,
    };
  }

  if (
    /\b(regulat|policy|law|act|court|lawsuit|antitrust|fine|ban|compliance|privacy|safety|copyright)\b/i.test(
      content,
    )
  ) {
    return {
      focus: "governance, legal obligations, and platform compliance",
      changedInsight:
        "Policy and legal rulings turn informal industry norms into enforceable operating boundaries.",
      changedBefore:
        "Organizations operated under self-regulation, ambiguous guidance, or legacy interpretations of technology rules.",
      changedNow:
        "Reported regulatory or legal actions clarify compliance expectations, disclosure duties, or market boundaries.",
      possibleInsight:
        "Early compliance alignment reduces rework and builds trust with enterprise customers.",
      possibleBefore:
        "Governance and auditability were often bolted on late after products reached scale.",
      possibleNow:
        "Teams that embed provenance, consent, and audit trails early can operate smoothly across jurisdictions.",
      adaptInsight:
        "Check whether the reported rule is proposed, enacted, or jurisdiction-specific before acting.",
      adaptBefore:
        "Product teams treated legal headlines uniformly without distinguishing draft proposals from binding mandates.",
      adaptNow:
        "Operations teams verify effective dates, affected product scopes, and documentation requirements with qualified counsel.",
      adaptExample: (subject, source) =>
        `Compare the ${source} update on "${subject}" against the official regulatory notice or court filing. Confirm whether your product footprint falls inside the affected scope and document any required data or disclosure controls.`,
    };
  }

  if (
    /\b(funding|raises?|valuation|series [a-f]|acquires?|acquisition|merger|ipo|revenue|market)\b/i.test(
      content,
    )
  ) {
    return {
      focus: "commercial roadmap, ecosystem consolidation, and vendor stability",
      changedInsight:
        "Capital allocation and strategic deals signal where platform ecosystems are consolidating.",
      changedBefore:
        "Competing tools operated independently with uncertain runway or fragmented distribution.",
      changedNow:
        "New capital or ownership alters a vendor's roadmap priorities, integrations, and long-term support trajectory.",
      possibleInsight:
        "Backed platforms may accelerate enterprise features, though pricing and packaging often shift post-deal.",
      possibleBefore:
        "Buyers evaluated startups purely on current point features without modeling consolidation risk.",
      possibleNow:
        "Teams can anticipate roadmap shifts, API continuity, and bundling changes across the vendor landscape.",
      adaptInsight:
        "Evaluate vendor lock-in and roadmap continuity alongside headline deal numbers.",
      adaptBefore:
        "Teams committed core workflows to a vendor without verifying exit paths or contract protections.",
      adaptNow:
        "Resilient teams track primary announcements, monitor SLA/pricing changes, and keep clean integration boundaries.",
      adaptExample: (subject, source) =>
        `If your stack touches the ecosystem around "${subject}" (reported by ${source}), check the company's primary statement for product timeline commitments and ensure your integration layers can adapt if pricing or APIs evolve.`,
    };
  }

  const isAI = categories.includes("AI");
  return {
    focus: isAI
      ? "applied AI capabilities and workflow integration"
      : "modern technology platforms and operational workflows",
    changedInsight: isAI
      ? "AI capabilities continue shifting from isolated demos into everyday operational systems."
      : "Incremental platform shifts steadily reshape how digital products are built and operated.",
    changedBefore: isAI
      ? "Teams treated AI outputs as standalone experiments disconnected from core workflows and verification."
      : "Organizations relied on established tooling patterns with slower release and integration cycles.",
    changedNow:
      "The reported update highlights concrete movement in product capability, distribution, or industry adoption.",
    possibleInsight:
      "Practical value comes from pairing the new capability with clear verification and measurable outcomes.",
    possibleBefore:
      "Adopting new capabilities required heavy custom plumbing and broad upfront commitments.",
    possibleNow:
      "Teams can run focused, low-risk evaluations to test whether the reported change improves real-world output.",
    adaptInsight:
      "Test the reported change on one concrete workflow before scaling it.",
    adaptBefore:
      "Readers consumed breaking tech headlines passively without connecting them to daily work.",
    adaptNow:
      "Action-oriented teams extract the core mechanism, verify the source claims, and run a bounded experiment.",
    adaptExample: (subject, source) =>
      `Review the original ${source} report on "${subject}", identify the specific workflow or user need it addresses, and run a small comparison against your current setup before changing production systems.`,
  };
}

export function buildStoryTemplateAnalysis(params: {
  headline: string;
  summary: string;
  source: string;
  categories: Category[];
}): NewsStory["analysis"] {
  const { headline, summary, source, categories } = params;
  const content = `${headline} ${summary}`;
  const details = distinctSummarySentences(summary, headline);
  const template = selectDomainTemplate(content, categories);

  const leadDetail =
    details[0] ??
    `${source} reports this development in ${template.focus}, though the publisher feed provides a concise summary rather than full technical specifications.`;
  const secondDetail =
    details[1] ??
    `Follow the linked ${source} report for full context, supporting evidence, and primary citations.`;

  const changePoints =
    details.length > 0
      ? details.slice(0, 3).map((detail) => `Reported detail: ${detail}`)
      : [
          `Headline update from ${source}: ${headline}.`,
          "The publisher feed excerpt adds no extended body text beyond the headline; open the original source for full reporting.",
        ];

  return {
    hitOnExisting: {
      insight: template.changedInsight,
      before: template.changedBefore,
      now: `${template.changedNow} Specifically: ${leadDetail}`,
      example: `${leadDetail}${details[1] ? ` ${details[1]}` : ""}`,
      points: changePoints,
    },
    newBreakthrough: {
      insight: template.possibleInsight,
      before: template.possibleBefore,
      now: template.possibleNow,
      example: `In the context of "${headline}", ${secondDetail}`,
      points: [
        `${template.possibleInsight} (${template.focus})`,
        secondDetail,
      ],
    },
    whatCanIDo: {
      insight: template.adaptInsight,
      before: template.adaptBefore,
      now: template.adaptNow,
      example: template.adaptExample(headline, source),
      points: [template.adaptExample(headline, source)],
    },
  };
}
