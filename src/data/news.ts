import type { NewsStory } from "@/types/news";

/**
 * Static prototype data. These stories are illustrative examples,
 * not verified live reporting. Only the Anthropic announcement URL
 * (for Story 1) refers to a real, known source.
 *
 * Image reuse rule (per spec): only `/images/news/img1.png` and
 * `/images/news/img2.png` are referenced by the seven news blocks.
 * The two physical files exist locally; their extensions are `.png`
 * even though the spec text uses `.jpg`. No other image is created
 * or referenced.
 */
export const NEWS_STORIES: NewsStory[] = [
  {
    id: "claude-opus-4-6",
    headline: "Anthropic launches Claude Opus 4.6",
    categories: ["AI"],
    source: "Anthropic",
    date: "2026-10-09",
    summary:
      "Anthropic releases Claude Opus 4.6, a frontier model aimed at long-horizon coding, multi-step agent workflows, and richer tool integration for production software teams.",
    image: "/images/news/img1.png",
    imageAlt:
      "Editorial photograph of an abstract glowing neural network pattern over a calm dark surface, used to illustrate the launch of Claude Opus 4.6.",
    sourceUrl: "https://www.anthropic.com/news/claude-opus-4-6",
    analysis: {
      hitOnExisting: {
        insight:
          "A new ceiling for what a small product team can ship in a quarter.",
        before:
          "A hypothetical food delivery app requires a 40-person team to build and maintain its customer app, restaurant dashboard, delivery tracking, backend, and payments.",
        now:
          "A smaller team of four developers uses Opus 4.6 to accelerate implementation, testing, debugging, and integration.",
        example:
          "A startup builds its food ordering MVP with four people using Claude Code and Opus 4.6, rather than staffing every development function separately. The team still owns architecture, security, payment verification, and production quality.\n\nIf AI-assisted development reduces the relevant development costs by 45%, an earlier cost of $1,000 becomes $550 — a saving of $450. For comparison, a cost of $1,000 reduced to $700 represents a 30% saving, not 45%.\n\nNote: the 45% reduction is a hypothetical illustration. It is not a verified Opus 4.6 benchmark, and real productivity gains depend on the codebase, team experience, and the kinds of tasks being delegated.",
      },
      newBreakthrough: {
        insight:
          "From autocomplete to a teammate that can finish a feature.",
        before:
          "Humans write and coordinate most of the implementation, using AI primarily to assist with individual coding tasks.",
        now:
          "Developers can delegate larger, multi-step workflows to AI agents that plan, modify files, run tools, and iterate with less step-by-step intervention.",
        example:
          "A founder describes a new restaurant booking feature. An AI coding agent inspects the codebase, implements the interface and backend changes, writes tests, and reports failures for review. The founder supervises and approves the release.",
      },
      whatCanIDo: {
        insight:
          "Learn to direct an agent before you learn another framework.",
        before:
          "A beginner focuses primarily on mastering programming languages, frameworks, syntax, and manual implementation before attempting a complete product.",
        now:
          "Combine programming fundamentals with AI-agent orchestration, API integration, system design, debugging, testing, security, and deployment.",
        example:
          "Build a food delivery MVP using Next.js, a database, a payment sandbox, and Claude Code. Give the agent a scoped feature, configure the required API credentials securely, test the order lifecycle, and deploy the working app. Learn the underlying code as you go.",
      },
    },
  },
  {
    id: "ai-coding-agents",
    headline: "AI coding agents transform software development",
    categories: ["Technology"],
    source: "Industry Briefing",
    date: "2026-09-22",
    summary:
      "AI coding agents move from in-editor assistance to end-to-end feature work, reshaping how engineering teams plan, review, and ship software.",
    image: "/images/news/img2.png",
    imageAlt:
      "Editorial photograph of a developer reviewing multi-pane code on a monitor, illustrating how agentic AI reshapes everyday software work.",
    analysis: {
      hitOnExisting: {
        insight:
          "The pull request is becoming the unit of work, not the unit of review.",
        before:
          "A typical engineering team measures output in lines of code and individual tickets. Reviewers read every diff end-to-end before merging, and QA is a separate, downstream department.",
        now:
          "Teams measure output in shipped features and validated behaviors. Reviewers sample diffs, focus on architecture and security, and trust automated checks for the routine parts.",
        example:
          "An eight-person platform team ships twenty small features per week instead of four larger ones. Two engineers act as reviewers and architects; the rest focus on scoping, integration, and edge cases. Headcount stays the same, throughput roughly triples, and the team's skill mix tilts toward system thinking rather than rote implementation.",
      },
      newBreakthrough: {
        insight:
          "An agent can hold the whole codebase in its head while you hold the goal in yours.",
        before:
          "Most AI assistance lived inside the editor: autocomplete, docstring generation, and one-off refactors. Context was short, and the developer stitched everything together.",
        now:
          "Agents maintain a working memory across long sessions, run tools and tests, and report failures with structured summaries. They can keep a feature in flight while the developer does something else.",
        example:
          "You open a ticket titled 'Add export to CSV for the orders report.' By the time you come back from a meeting, the agent has added the export endpoint, generated a test suite, run the tests, fixed two failures, and posted a summary with the diff. You review, adjust the column order, and merge.",
      },
      whatCanIDo: {
        insight:
          "Get good at writing the brief, not just the code.",
        before:
          "Most engineers learn to write clear code first and clear documentation later, if at all. Tickets are short and rely on tribal knowledge.",
        now:
          "The defining skill is writing a precise, testable brief: what the feature should do, what 'done' looks like, what it must not do, and how to verify it.",
        example:
          "Practice by writing a one-page spec for a small feature before coding it. Include the user story, the acceptance criteria, the failure modes, and the test cases. Hand it to an AI coding agent and see how close it gets on the first pass. Iterate on the brief, not just the code.",
      },
    },
  },
  {
    id: "fusion-frontier",
    headline: "The next frontier in fusion research",
    categories: ["Technology"],
    source: "Science Correspondent",
    date: "2026-08-30",
    summary:
      "Researchers report progress on confinement time and tritium fuel cycles, narrowing the practical gap between experimental fusion reactors and grid-scale power.",
    image: "/images/news/img1.png",
    imageAlt:
      "Editorial photograph of a glowing fusion reactor chamber interior, used to illustrate advances in confinement and fuel-cycle research.",
    analysis: {
      hitOnExisting: {
        insight:
          "Fusion stops being a moonshot and starts being an engineering program.",
        before:
          "Fusion projects were funded like basic research: long horizons, uncertain outcomes, and no clear line between science and product. Energy planning treated fusion as a distant assumption.",
        now:
          "Fusion programs look like other large engineering programs — staged milestones, vendor supply chains, and concrete targets for net energy, fuel cost, and grid integration.",
        example:
          "A national lab publishes a 10-year roadmap with named vendors for superconducting magnets, tritium handling, and balance-of-plant systems. Utility planners begin modeling fusion alongside wind and nuclear in their long-term scenarios, even though commercial output is still years away.",
      },
      newBreakthrough: {
        insight:
          "The fuel cycle moves from a chemistry problem to a supply-chain problem.",
        before:
          "Tritium is scarce, expensive, and largely a by-product of fission reactors. Any fusion plant had to assume uncertain tritium availability for its entire lifetime.",
        now:
          "Improved breeding-blanket designs and dedicated tritium-producing test facilities make it plausible to plan fusion fleets with a known, contracted tritium supply rather than a hopeful one.",
        example:
          "A fusion startup contracts with two tritium producers and designs its breeding blankets so each plant produces slightly more tritium than it consumes. Over a decade, a small fleet becomes tritium-positive, and later plants are fueled by earlier ones.",
      },
      whatCanIDo: {
        insight:
          "Track fusion the way you track batteries — as a portfolio option, not a curiosity.",
        before:
          "Most investors, students, and policy makers treated fusion as a single binary question: does it work, yes or no?",
        now:
          "Fusion is a set of sub-problems — magnets, fuel, materials, balance of plant — each with its own maturity curve. Tracking the parts separately gives a much better forecast than tracking the whole.",
        example:
          "Set up a simple tracker with three columns: confinement milestones, tritium supply chain, and high-temperature materials. Update it quarterly. You will form a sharper view of when grid-scale fusion is plausible than you would by reading headline news.",
      },
    },
  },
  {
    id: "apple-spatial",
    headline: "Apple expands its spatial computing ecosystem",
    categories: ["Technology"],
    source: "Industry Watch",
    date: "2026-07-18",
    summary:
      "Apple broadens its spatial computing platform with new developer tools, enterprise workflows, and a wider range of native apps designed for head-up, hands-free use.",
    image: "/images/news/img2.png",
    imageAlt:
      "Editorial photograph of a designer adjusting a spatial interface on a mixed-reality headset, illustrating the growth of the spatial computing ecosystem.",
    analysis: {
      hitOnExisting: {
        insight:
          "The desk stops being the only place work happens.",
        before:
          "Most enterprise software assumes a desk, a keyboard, and a large monitor. Field work, manufacturing floors, and clinical settings rely on paper, two-way radios, or custom ruggedized tablets.",
        now:
          "Spatial computing platforms support the same enterprise apps in a head-up form factor, with voice and gesture as first-class inputs. Workers keep their hands on the task and their eyes on the data.",
        example:
          "A field-service technician diagnosing a turbine fault wears a headset that overlays torque readings, schematics, and the service history directly above the component. They dictate a fix, the system logs it, and the supervisor sees it in real time without anyone holding a clipboard.",
      },
      newBreakthrough: {
        insight:
          "Spatial apps become practical when they share a runtime, not when they share a screen.",
        before:
          "Early spatial apps were each their own island: separate input models, separate UI toolkits, and no way to appear together in the user's space. Moving data between them meant leaving the experience.",
        now:
          "A shared spatial runtime lets apps anchor windows, share inputs, and respect the user's physical space. Apps can sit alongside each other the way desktop apps always have.",
        example:
          "A surgeon runs a planning app, a live imaging feed, and a hospital dashboard side by side in the operating room. Each app is from a different vendor, yet they all anchor to the same physical coordinate system and the surgeon moves between them with a glance.",
      },
      whatCanIDo: {
        insight:
          "Pick one workflow and make it spatial, end to end.",
        before:
          "Most teams adopt new form factors by porting a flagship app and waiting to see what sticks. Adoption stalls because the rest of the workflow is still screen-bound.",
        now:
          "The pattern that works is choosing a single workflow — for example, a daily inspection, a weekly review, or a recurring training — and rebuilding it end to end for the new form factor, including the data capture on the back end.",
        example:
          "Pick one recurring meeting in your team that lives mostly on a shared screen. Build a spatial version of it: one shared anchor for the agenda, one for the document, and voice-driven capture for decisions. Run it for two weeks; measure whether decisions actually get made faster.",
      },
    },
  },
  {
    id: "ai-accelerates-science",
    headline: "AI accelerates scientific research",
    categories: ["AI", "Technology"],
    source: "Research Review",
    date: "2026-09-05",
    summary:
      "AI systems help scientists generate hypotheses, design experiments, and sift through large datasets, shortening the path from question to result in real labs.",
    image: "/images/news/img1.png",
    imageAlt:
      "Editorial photograph of a scientist reviewing algorithmic output alongside lab notebooks, illustrating AI-augmented scientific research.",
    analysis: {
      hitOnExisting: {
        insight:
          "The lab notebook moves from a record of what happened to a record of what was tried.",
        before:
          "A graduate student spends most of their time on the long middle: searching prior work, designing controls, running routine analyses, and writing up results.",
        now:
          "AI assistants handle literature triage, propose candidate experiments, and surface anomalies in raw data. The scientist spends more time choosing the right question and verifying the answer.",
        example:
          "A biology postdoc runs a screen of 4,000 compounds against a target protein. An AI system flags the 24 most plausible hits, summarizes why, and suggests follow-up assays. The postdoc focuses on those 24 instead of chasing all 4,000.",
      },
      newBreakthrough: {
        insight:
          "Hypothesis generation becomes a queryable scientific instrument.",
        before:
          "Hypotheses lived in the heads of senior researchers and were refined slowly over years. Junior researchers had limited ways to propose new directions or stress-test existing ones.",
        now:
          "An AI system trained on the scientific literature can generate ranked, falsifiable hypotheses for a given question and dataset, with the evidence it used to rank them. Researchers can query it like an instrument.",
        example:
          "A climate scientist asks the system: 'Which two variables in this dataset most plausibly explain the residual variance after accounting for known forcings?' The system returns three ranked candidates, the literature it drew from, and an experiment that would discriminate between them in a week.",
      },
      whatCanIDo: {
        insight:
          "Build a tight feedback loop between AI suggestions and lab reality.",
        before:
          "Most scientists learned to be skeptical of computational shortcuts that produced papers but did not change how experiments were run.",
        now:
          "The credible path is using AI to design experiments that are quick, cheap, and decisive in the lab, and using the lab results to keep the AI honest.",
        example:
          "Pick one question you have answered slowly in the past. Ask an AI tool to propose three cheap experiments that would discriminate between the leading explanations. Run the cheapest one. Compare what the AI would have predicted with what actually happened. Iterate.",
      },
    },
  },
  {
    id: "battery-ev",
    headline:
      "Breakthroughs in battery technology reshape EV development",
    categories: ["Technology"],
    source: "Industry Analysis",
    date: "2026-08-12",
    summary:
      "New battery chemistries and manufacturing techniques improve energy per kilogram and cycle life, changing the cost and design trade-offs for electric vehicles.",
    image: "/images/news/img2.png",
    imageAlt:
      "Editorial photograph of an automotive battery module on a workshop bench, illustrating advances in EV battery technology.",
    analysis: {
      hitOnExisting: {
        insight:
          "Range anxiety moves from a buyer question to a planning question.",
        before:
          "Most EV buyers weighed range, charging time, and price together as one decision. Public charging was a hard constraint for anyone without a home charger.",
        now:
          "Higher energy density, faster charging, and longer cycle life shift the trade-off: range becomes generous for most daily use, and charging speed becomes the planning variable.",
        example:
          "A family of five replaces a 300 km-range EV they charged nightly with a 600 km-range EV they charge twice a week. Long trips are still planned around chargers, but daily driving becomes as routine as refueling.",
      },
      newBreakthrough: {
        insight:
          "Battery design becomes a thermal and software problem as much as a chemistry problem.",
        before:
          "Battery performance was set mostly at the factory. Software mainly managed the dashboard view of charge and health.",
        now:
          "Battery management software actively shapes performance: preconditioning cells for fast charging, balancing packs across cells, and updating limits over the life of the vehicle. The hardware gets more capable because the software gets smarter.",
        example:
          "On a road trip, the car preheats its pack ten minutes before a fast-charger stop. The driver plugs in, charges to 80% in twelve minutes instead of thirty, and drives on. Three years in, the pack software has learned this driver's pattern and tuned itself.",
      },
      whatCanIDo: {
        insight:
          "Treat the battery as a system, not a black box.",
        before:
          "Most EV owners charged to 100% when convenient and learned about degradation only when range started to drop.",
        now:
          "Owners who understand their battery's thermal and charging profile get meaningfully more life out of it, with no extra hardware.",
        example:
          "If you own an EV, learn its recommended charge window (often 20–80% for daily driving), how preconditioning works on long trips, and how ambient temperature affects fast charging. Set a charge schedule in the car's software that fits your routine. These are small changes that meaningfully extend pack life.",
      },
    },
  },
  {
    id: "sports-analytics",
    headline: "Predictive analytics transforms live strategy",
    categories: ["AI", "Technology"],
    source: "Sports Desk",
    date: "2026-09-28",
    summary:
      "Modern clubs use tracking data and predictive models to shape game plans, scout talent, and manage injuries, changing how decisions are made across the roster.",
    image: "/images/news/img1.png",
    imageAlt:
      "Editorial photograph of a sports analyst reviewing player-tracking data on a large screen, illustrating the modern use of analytics in team strategy.",
    analysis: {
      hitOnExisting: {
        insight:
          "The eye test becomes a hypothesis, not a verdict.",
        before:
          "Coaches and scouts relied primarily on live viewing, instinct, and reputation. Player decisions were made by a handful of trusted voices, and the rest of the organization adjusted around them.",
        now:
          "Tracking data and predictive models surface patterns the eye misses: a winger's pressing triggers, a defender's positioning under specific ball trajectories, or a striker's finishing on different service types. The eye test still matters — but as one input among several.",
        example:
          "A mid-table club identifies a 19-year-old in a lower division whose pressing numbers and off-ball runs match the profile of a starter they cannot afford. They sign him for a fraction of the headline price, and he plays 30 games in his first season.",
      },
      newBreakthrough: {
        insight:
          "In-game decisions get modeled, not just debated.",
        before:
          "In-game tactical changes depended on the head coach reading the game in real time and the bench relaying messages. Decisions were made under pressure, with limited information.",
        now:
          "Teams model likely outcomes of tactical changes from tracking data during the match, and the staff on the bench sees ranked suggestions alongside the live video feed. The coach still decides, but the room is more informed.",
        example:
          "Down a goal at halftime, the analytics screen suggests two tactical changes with very different risk-and-reward profiles. The coach picks one and explains it on the broadcast after the game: 'The numbers said one thing, the dressing room said another, and we split the difference.'",
      },
      whatCanIDo: {
        insight:
          "Learn to read the data, not just the highlights.",
        before:
          "Most fans consumed sports through commentary, highlights, and tribal knowledge of their own team.",
        now:
          "Public tracking data and well-explained metrics let fans follow teams tactically, not just emotionally. The result is a much richer view of why a team wins.",
        example:
          "Pick one team you already follow. Spend one weekend reading two trusted tactical analysts and one trusted public-data source (league-provided or independent). Watch the next match with the data open in a second tab. You will see patterns you missed for years.",
      },
    },
  },
];

/**
 * The default story selected when the app first loads.
 * Picks Story 1 (Claude Opus 4.6) so the panel is populated on mount.
 */
export const DEFAULT_STORY_ID = NEWS_STORIES[0]?.id ?? null;