import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { resolveThumbnailAssets } from "@/lib/image-generator";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawTitle = (searchParams.get("title") || "AI & Technology Update").trim();
  const category = (searchParams.get("category") || "Technology").trim();
  const focus = (searchParams.get("focus") || "Developer Platforms").trim();
  const source = (searchParams.get("source") || "NewsX Verified").trim();
  const domain = (searchParams.get("domain") || "").trim();
  const score = (searchParams.get("score") || "88").trim();

  const headline =
    rawTitle.length > 108 ? `${rawTitle.slice(0, 105).trim()}…` : rawTitle;

  const assets = await resolveThumbnailAssets({
    category,
    focus,
    domain,
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          backgroundColor: assets.surfaceHex,
          color: "#F8FAFC",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          overflow: "hidden",
        }}
      >
        {assets.backdropDataUri ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={assets.backdropDataUri}
            alt=""
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: 0.34,
            }}
          />
        ) : null}

        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            background: `linear-gradient(135deg, ${assets.surfaceHex}F2 18%, ${assets.primaryHex}CC 72%, ${assets.accentHex}99 100%)`,
          }}
        />

        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                borderRadius: "999px",
                backgroundColor: assets.primaryHex,
                padding: "10px 22px",
                fontSize: "20px",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "#FFFFFF",
              }}
            >
              {category}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,0.28)",
                backgroundColor: "rgba(15, 23, 42, 0.55)",
                padding: "10px 22px",
                fontSize: "20px",
                fontWeight: 600,
                color: "#E2E8F0",
              }}
            >
              {focus}
            </div>
          </div>

          {assets.iconDataUri ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "84px",
                height: "84px",
                borderRadius: "22px",
                border: "1px solid rgba(255,255,255,0.25)",
                backgroundColor: "rgba(255,255,255,0.12)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={assets.iconDataUri}
                alt=""
                width={52}
                height={52}
              />
            </div>
          ) : null}
        </div>

        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            maxWidth: "1020px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: headline.length > 75 ? "44px" : "52px",
              fontWeight: 700,
              lineHeight: 1.14,
              letterSpacing: "-0.025em",
              color: "#FFFFFF",
            }}
          >
            {headline}
          </div>
        </div>

        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.22)",
            paddingTop: "24px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {assets.faviconDataUri ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={assets.faviconDataUri}
                alt=""
                width={34}
                height={34}
                style={{
                  borderRadius: "8px",
                  backgroundColor: "#FFFFFF",
                }}
              />
            ) : null}
            <div
              style={{
                display: "flex",
                fontSize: "24px",
                fontWeight: 600,
                color: "#F1F5F9",
              }}
            >
              {source}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "20px",
              fontWeight: 700,
              color: "#E2E8F0",
              letterSpacing: "0.06em",
            }}
          >
            <span>NEWSX VERIFIED</span>
            <span style={{ color: assets.accentHex }}>· {score}%</span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 675,
      headers: {
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    },
  );
}
