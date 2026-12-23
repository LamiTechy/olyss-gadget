import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { products, questions } from "@/db/schema";
import { clientKey, firstIssue, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const bodySchema = z.object({
  productId: z.string().min(1).max(40),
  question: z.string().trim().min(6, "Ask a full question").max(400),
  askedBy: z.string().trim().max(60).optional(),
});

/** Customer question on a product page (shown once Olyss answers). */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "questions"), 8, 60_000);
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

  await db.insert(questions).values({
    id: `q_${randomBytes(8).toString("hex")}`,
    productId: parsed.data.productId,
    question: parsed.data.question,
    askedBy: parsed.data.askedBy || null,
  });

  return NextResponse.json({
    ok: true,
    message: "Question sent. Olyss will answer it here shortly.",
  });
}
