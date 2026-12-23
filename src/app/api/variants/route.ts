import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { productVariants } from "@/db/schema";

/** Variant options for one product — used to edit a cart line's variant. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = (searchParams.get("productId") ?? "").trim().slice(0, 40);
  if (!productId) {
    return NextResponse.json({ items: [] });
  }

  const db = await getDb();
  const rows = await db
    .select({
      id: productVariants.id,
      storage: productVariants.storage,
      ram: productVariants.ram,
      colour: productVariants.colour,
      price: productVariants.price,
      compareAtPrice: productVariants.compareAtPrice,
      stock: productVariants.stock,
    })
    .from(productVariants)
    .where(
      and(
        eq(productVariants.productId, productId),
        eq(productVariants.archived, false)
      )
    )
    .orderBy(asc(productVariants.position), asc(productVariants.id));

  const items = rows.map((v) => ({
    id: v.id,
    variantKey: v.id,
    label: [v.storage, v.ram, v.colour].filter(Boolean).join(" · ") || "Standard",
    price: v.price,
    compareAtPrice: v.compareAtPrice,
    stock: v.stock,
  }));

  return NextResponse.json(
    { items },
    { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } }
  );
}
