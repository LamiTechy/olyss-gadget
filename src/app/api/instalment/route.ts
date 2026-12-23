import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { getDb } from "@/db";
import { instalmentRequests } from "@/db/schema";
import { clientKey, firstIssue, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const bodySchema = z.object({
  productId: z.string().max(40).optional(),
  productName: z.string().max(120).optional(),
  name: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z.string().trim().regex(/^[0-9+\-\s()]{7,20}$/, "Enter a valid phone number"),
  email: z.string().trim().toLowerCase().email("Enter a valid email").optional().or(z.literal("")),
  monthlyBudget: z.number().int().min(1000).max(10_000_000).optional(),
  durationMonths: z.number().int().min(1).max(24).optional(),
});

/** "Request instalment plan" — the admin follows up manually. */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "instalment"), 6, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: firstIssue(parsed.error) },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const db = await getDb();
  await db.insert(instalmentRequests).values({
    id: `inst_${randomBytes(8).toString("hex")}`,
    productId: data.productId || null,
    productName: data.productName || null,
    name: data.name,
    phone: data.phone,
    email: data.email || null,
    monthlyBudget: data.monthlyBudget ?? null,
    durationMonths: data.durationMonths ?? null,
  });

  return NextResponse.json({
    ok: true,
    message: "Request received. An Olyss adviser will call you within one working day.",
  });
}
