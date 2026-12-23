import { NextResponse } from "next/server";
import { z } from "zod";
import { validatePromo } from "@/lib/orders";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const bodySchema = z.object({
  code: z.string().trim().min(1, "Enter a promo code").max(30),
  subtotal: z.number().int().min(0).max(100_000_000),
});

/** Validates a promo code against the database and previews the discount. */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "promo"), 20, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a promo code" },
      { status: 400 }
    );
  }

  const result = await validatePromo(parsed.data.code, parsed.data.subtotal);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
