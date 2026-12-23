import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users, verificationTokens } from "@/db/schema";
import { sendPasswordResetEmail } from "@/lib/email";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { site } from "@/lib/site";

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

/** Sends a password reset link. Always answers OK (no account enumeration). */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "forgot"), 5, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a valid email" },
      { status: 400 }
    );
  }

  const email = parsed.data.email;
  const db = await getDb();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (user) {
    const identifier = `reset:${email}`;
    const token = randomBytes(24).toString("hex");
    await db
      .delete(verificationTokens)
      .where(eq(verificationTokens.identifier, identifier));
    await db.insert(verificationTokens).values({
      identifier,
      token,
      expires: new Date(Date.now() + 60 * 60 * 1000),
    });
    const url = `${site.origin}/reset-password?email=${encodeURIComponent(email)}&token=${token}`;
    void sendPasswordResetEmail(email, user.name, url).catch(() => null);
  }

  return NextResponse.json({
    ok: true,
    message: "If that email has an account, a reset link is on its way.",
  });
}
