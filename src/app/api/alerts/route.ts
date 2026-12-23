import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { getDb } from "@/db";
import { priceAlerts, products, stockAlerts } from "@/db/schema";
import { eq } from "drizzle-orm";
import { clientKey, firstIssue, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const bodySchema = z.object({
  kind: z.enum(["stock", "price"]),
  productId: z.string().min(1).max(40),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  targetPrice: z.number().int().min(1).max(100_000_000).optional(),
});

/** Back-in-stock ("Notify me") and price-drop alerts from product pages. */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "alerts"), 15, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: firstIssue(parsed.error) },
      { status: 400 }
    );
  }

  const { kind, productId, email, targetPrice } = parsed.data;
  const db = await getDb();
  const [product] = await db
    .select({ id: products.id, archived: products.archived })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product || product.archived) {
    return NextResponse.json(
      { ok: false, error: "This gadget is no longer available" },
      { status: 404 }
    );
  }

  if (kind === "stock") {
    await db
      .insert(stockAlerts)
      .values({
        id: `sa_${randomBytes(8).toString("hex")}`,
        productId,
        email,
      })
      .onConflictDoNothing();
    return NextResponse.json({
      ok: true,
      message: "Done. We'll email you as soon as it's back in stock.",
    });
  }

  await db
    .insert(priceAlerts)
    .values({
      id: `pa_${randomBytes(8).toString("hex")}`,
      productId,
      email,
      targetPrice: targetPrice ?? null,
      kind: "price_drop",
    })
    .onConflictDoUpdate({
      target: [priceAlerts.productId, priceAlerts.email],
      set: { targetPrice: targetPrice ?? null, notifiedAt: null, createdAt: new Date() },
    });

  return NextResponse.json({
    ok: true,
    message: "Done. We'll email you when the price drops.",
  });
}
