import { NextResponse } from "next/server";
import { z } from "zod";
import { recommendProducts } from "@/lib/catalogue";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const bodySchema = z.object({
  budget: z.enum(["under-200k", "200-400k", "400-700k", "700k-plus", "any"]),
  use: z.enum(["photos", "gaming", "social", "school", "work", "battery"]),
  brand: z.string().trim().max(40).default("any"),
  condition: z.enum(["any", "new", "uk_used", "refurbished", "open_box"]),
});

/** Find My Gadget — returns three scored recommendations with reasons. */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "finder"), 20, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please answer each question" },
      { status: 400 }
    );
  }

  const results = await recommendProducts(parsed.data, 3);
  return NextResponse.json({ ok: true, results });
}
