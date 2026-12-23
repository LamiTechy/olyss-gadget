import { NextResponse } from "next/server";
import { getProductsBySlugs } from "@/lib/catalogue";

const MAX_SLUGS = 10;

/** Current product data for the wishlist (price-drop flags) and compare table. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slugs = (searchParams.get("slugs") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_SLUGS);

  const items = await getProductsBySlugs(slugs);

  return NextResponse.json(
    { items },
    {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      },
    }
  );
}
