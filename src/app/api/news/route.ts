import { NextResponse } from "next/server";
import { fetchLiveNews } from "@/lib/live-news";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const result = await fetchLiveNews();
  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
