import type { Category } from "@/types/news";

export interface ThumbnailAssets {
  primaryHex: string;
  accentHex: string;
  surfaceHex: string;
  iconDataUri: string | null;
  faviconDataUri: string | null;
  backdropDataUri: string | null;
}

const paletteCache = new Map<
  string,
  { primaryHex: string; accentHex: string; surfaceHex: string }
>();
const iconCache = new Map<string, string | null>();
const faviconCache = new Map<string, string | null>();
const backdropCache = new Map<string, string | null>();

const CATEGORY_SEEDS: Record<string, { hex: string; query: string; artQuery: string }> = {
  "Models & LLMs": {
    hex: "CB242A",
    query: "brain neural",
    artQuery: "abstract geometric light",
  },
  "Agents & Coding": {
    hex: "2563EB",
    query: "terminal code",
    artQuery: "modern architecture grid",
  },
  "AI Hardware": {
    hex: "0F766E",
    query: "microchip processor",
    artQuery: "industrial machine futuristic",
  },
  Research: {
    hex: "7C3AED",
    query: "atom science",
    artQuery: "observatory cosmos light",
  },
  "Safety & Policy": {
    hex: "B45309",
    query: "shield lock",
    artQuery: "classical columns architecture",
  },
  Cybersecurity: {
    hex: "DC2626",
    query: "cyber security shield",
    artQuery: "dark steel pattern",
  },
  "Cloud & Infra": {
    hex: "0284C7",
    query: "cloud server",
    artQuery: "bridge steel structure",
  },
  "Chips & Silicon": {
    hex: "059669",
    query: "cpu circuit",
    artQuery: "kinetic sculpture geometric",
  },
  "Robotics & Devices": {
    hex: "EA580C",
    query: "robot automation",
    artQuery: "futuristic spacecraft design",
  },
  "Developer Platforms": {
    hex: "4F46E5",
    query: "code brackets",
    artQuery: "bauhaus geometric composition",
  },
};

export function buildThumbnailUrl(params: {
  headline: string;
  category: Category;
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
    focus: params.focus || (params.category === "AI" ? "Models & LLMs" : "Developer Platforms"),
    source: params.source.slice(0, 48),
    ...(domain ? { domain } : {}),
    ...(params.trustScore ? { score: String(params.trustScore) } : {}),
  });

  return `/api/thumbnail?${query.toString()}`;
}

async function fetchAsDataUri(
  url: string,
  timeoutMs = 2500,
): Promise<string | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "User-Agent": "NewsX/1.0" },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/png";
    if (contentType.includes("text/html")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength < 64 || buf.byteLength > 1_500_000) return null;
    const mime = contentType.split(";")[0].trim();
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

async function fetchColorScheme(
  seedHex: string,
): Promise<{ primaryHex: string; accentHex: string; surfaceHex: string }> {
  const cached = paletteCache.get(seedHex);
  if (cached) return cached;

  const fallback = {
    primaryHex: `#${seedHex}`,
    accentHex: "#F59E0B",
    surfaceHex: "#14161A",
  };

  try {
    const res = await fetch(
      `https://www.thecolorapi.com/scheme?hex=${seedHex}&mode=analogic&count=4`,
      { signal: AbortSignal.timeout(2200) },
    );
    if (!res.ok) {
      paletteCache.set(seedHex, fallback);
      return fallback;
    }
    const data = (await res.json()) as {
      colors?: Array<{ hex?: { value?: string } }>;
    };
    const colors = (data.colors ?? [])
      .map((c) => c.hex?.value)
      .filter((v): v is string => typeof v === "string" && /^#[0-9A-F]{6}$/i.test(v));

    const result = {
      primaryHex: colors[0] ?? fallback.primaryHex,
      accentHex: colors[2] ?? colors[1] ?? fallback.accentHex,
      surfaceHex: "#111318",
    };
    paletteCache.set(seedHex, result);
    return result;
  } catch {
    paletteCache.set(seedHex, fallback);
    return fallback;
  }
}

async function fetchIconifyIcon(query: string): Promise<string | null> {
  if (iconCache.has(query)) return iconCache.get(query) ?? null;

  try {
    const searchRes = await fetch(
      `https://api.iconify.design/search?query=${encodeURIComponent(query)}&limit=3`,
      { signal: AbortSignal.timeout(2200) },
    );
    if (!searchRes.ok) {
      iconCache.set(query, null);
      return null;
    }
    const data = (await searchRes.json()) as { icons?: string[] };
    const iconName = data.icons?.[0];
    if (!iconName || !iconName.includes(":")) {
      iconCache.set(query, null);
      return null;
    }
    const [prefix, name] = iconName.split(":");
    // Request PNG or SVG from Iconify API — Satori handles SVG data URIs cleanly
    const svgUrl = `https://api.iconify.design/${encodeURIComponent(prefix)}/${encodeURIComponent(name)}.svg?color=%23ffffff&width=72&height=72`;
    const svgRes = await fetch(svgUrl, { signal: AbortSignal.timeout(2200) });
    if (!svgRes.ok) {
      iconCache.set(query, null);
      return null;
    }
    const svgText = await svgRes.text();
    if (!svgText.includes("<svg")) {
      iconCache.set(query, null);
      return null;
    }
    const dataUri = `data:image/svg+xml;base64,${Buffer.from(svgText).toString("base64")}`;
    iconCache.set(query, dataUri);
    return dataUri;
  } catch {
    iconCache.set(query, null);
    return null;
  }
}

async function fetchArtOrNoiseBackdrop(
  focus: string,
  artQuery: string,
  primaryHex: string,
): Promise<string | null> {
  if (backdropCache.has(focus)) return backdropCache.get(focus) ?? null;

  // 1. Optional Europeana / Rijksmuseum if keys exist in repository environment
  const europeanaKey = process.env.EUROPEANA_API_KEY?.trim();
  if (europeanaKey) {
    try {
      const res = await fetch(
        `https://api.europeana.eu/record/v2/search.json?wskey=${encodeURIComponent(
          europeanaKey,
        )}&query=${encodeURIComponent(artQuery)}&media=true&rows=3`,
        { signal: AbortSignal.timeout(2200) },
      );
      if (res.ok) {
        const json = (await res.json()) as {
          items?: Array<{ edmPreview?: string[] }>;
        };
        const preview = json.items?.[0]?.edmPreview?.[0];
        if (preview) {
          const uri = await fetchAsDataUri(preview, 2200);
          if (uri) {
            backdropCache.set(focus, uri);
            return uri;
          }
        }
      }
    } catch {
      // fall through to free APIs
    }
  }

  // 2. Free no-key Art Institute of Chicago API
  try {
    const res = await fetch(
      `https://api.artic.edu/api/v1/artworks/search?q=${encodeURIComponent(
        artQuery,
      )}&fields=id,title,image_id&limit=4`,
      { signal: AbortSignal.timeout(2500) },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        data?: Array<{ image_id?: string }>;
      };
      const imageId = (data.data ?? []).find((item) => item.image_id)?.image_id;
      if (imageId) {
        const iiifUrl = `https://www.artic.edu/iiif/2/${imageId}/full/843,/0/default.jpg`;
        const uri = await fetchAsDataUri(iiifUrl, 2800);
        if (uri) {
          backdropCache.set(focus, uri);
          return uri;
        }
      }
    }
  } catch {
    // fall through to PHP-Noise
  }

  // 3. Free no-key PHP-Noise procedural texture API
  const cleanHex = primaryHex.replace("#", "");
  const r = parseInt(cleanHex.slice(0, 2), 16) || 30;
  const g = parseInt(cleanHex.slice(2, 4), 16) || 40;
  const b = parseInt(cleanHex.slice(4, 6), 16) || 60;
  const noiseUrl = `https://php-noise.com/noise.php?r=${r}&g=${g}&b=${b}&tiles=48&tileSize=8&borderWidth=0&mode=brightness`;
  const noiseUri = await fetchAsDataUri(noiseUrl, 2500);
  backdropCache.set(focus, noiseUri);
  return noiseUri;
}

async function fetchPublisherFavicon(domain: string): Promise<string | null> {
  if (!domain) return null;
  if (faviconCache.has(domain)) return faviconCache.get(domain) ?? null;

  // Free no-key Icon Horse favicon service (PNG output)
  const uri = await fetchAsDataUri(
    `https://icon.horse/icon/${encodeURIComponent(domain)}`,
    2000,
  );
  faviconCache.set(domain, uri);
  return uri;
}

export async function resolveThumbnailAssets(params: {
  category: string;
  focus: string;
  domain: string;
}): Promise<ThumbnailAssets> {
  const seed =
    CATEGORY_SEEDS[params.focus] ??
    (params.category === "AI"
      ? CATEGORY_SEEDS["Models & LLMs"]
      : CATEGORY_SEEDS["Developer Platforms"]);

  const [palette, iconDataUri, faviconDataUri, backdropDataUri] =
    await Promise.all([
      fetchColorScheme(seed.hex),
      fetchIconifyIcon(seed.query),
      fetchPublisherFavicon(params.domain),
      fetchArtOrNoiseBackdrop(params.focus, seed.artQuery, seed.hex),
    ]);

  return {
    ...palette,
    iconDataUri,
    faviconDataUri,
    backdropDataUri,
  };
}
