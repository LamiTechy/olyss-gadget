import { NextResponse } from "next/server";
import { parseShopParams, toFilters, SHOP_PAGE_SIZE } from "@/components/shop/url";
import { listProducts } from "@/lib/catalogue";

/** Filtered catalogue page — powers infinite scroll on /shop. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sp: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    sp[key] = value;
  });
  const params = parseShopParams(sp);
  const result = await listProducts(toFilters(params, SHOP_PAGE_SIZE));

  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, max-age=30, stale-while-revalidate=300",
    },
  });
}
