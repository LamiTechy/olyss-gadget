import { NextResponse } from "next/server";
import { z } from "zod";
import { addBrevoContact } from "@/lib/email";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

/** Newsletter sign-up — adds the contact to the Brevo list. */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "newsletter"), 10, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a valid email" },
      { status: 400 }
    );
  }

  await addBrevoContact(parsed.data.email);
  return NextResponse.json({
    ok: true,
    message: "You're on the list. Deals and new drops, no spam.",
  });
}
