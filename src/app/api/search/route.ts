import { NextResponse } from "next/server";
import { searchSuggestions } from "@/lib/catalogue";

const POPULAR = ["iPhone", "Samsung", "smartwatch", "AirPods", "iPad", "refurbished"];

/**
 * Lightweight catalogue search backed by Postgres — full-text (websearch)
 * with an ILIKE substring fallback, no pg_trgm required. The response shape
 * is consumed by the search overlay.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 80);

  const items = q.length >= 2 ? await searchSuggestions(q, 8) : [];

  return NextResponse.json(
    { items, popular: POPULAR },
    { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=300" } }
  );
}
