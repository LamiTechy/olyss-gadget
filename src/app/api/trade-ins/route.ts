import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { getDb } from "@/db";
import { tradeIns } from "@/db/schema";
import { clientKey, firstIssue, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const bodySchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z.string().trim().regex(/^[0-9+\-\s()]{7,20}$/, "Enter a valid phone number"),
  whatsapp: z.string().trim().max(32).optional().or(z.literal("")),
  deviceModel: z.string().trim().min(2, "Tell us the device model").max(100),
  storage: z.string().trim().max(30).optional().or(z.literal("")),
  condition: z.enum(["new", "uk_used", "refurbished", "open_box"]),
  description: z.string().trim().max(800).optional().or(z.literal("")),
  photos: z.array(z.string().url().max(500)).max(4).optional(),
  wantsProductId: z.string().max(40).optional().or(z.literal("")),
});

/** Swap & Upgrade — trade-in quote request. */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "trade-ins"), 6, 60_000);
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
  await db.insert(tradeIns).values({
    id: `ti_${randomBytes(8).toString("hex")}`,
    name: data.name,
    phone: data.phone,
    whatsapp: data.whatsapp || null,
    deviceModel: data.deviceModel,
    storage: data.storage || null,
    condition: data.condition,
    description: data.description || null,
    photos: data.photos ?? [],
    wantsProductId: data.wantsProductId || null,
  });

  return NextResponse.json({
    ok: true,
    message: "Request sent! We'll review your device and reply with an offer within one working day.",
  });
}
