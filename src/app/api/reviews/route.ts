import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { products, reviews } from "@/db/schema";
import { clientKey, firstIssue, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const bodySchema = z.object({
  productId: z.string().min(1).max(40),
  authorName: z.string().trim().min(2, "Enter your name").max(60),
  authorLocation: z.string().trim().max(60).optional(),
  rating: z.number().int().min(1, "Choose a star rating").max(5),
  title: z.string().trim().max(80).optional(),
  body: z.string().trim().min(10, "Tell us a little more (10+ characters)").max(1200),
  photos: z.array(z.string().url().max(500)).max(3).optional(),
});

/** Customer review — saved as pending until an admin approves it. */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "reviews"), 5, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: firstIssue(parsed.error) },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, parsed.data.productId))
    .limit(1);
  if (!product) {
    return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
  }

  const data = parsed.data;
  await db.insert(reviews).values({
    id: `rev_${randomBytes(8).toString("hex")}`,
    productId: data.productId,
    authorName: data.authorName,
    authorLocation: data.authorLocation || null,
    rating: data.rating,
    title: data.title || null,
    body: data.body,
    photos: data.photos ?? [],
    status: "pending",
  });

  return NextResponse.json({
    ok: true,
    message: "Thanks! Your review is in for approval and will show up soon.",
  });
}
