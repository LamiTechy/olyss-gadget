import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { and, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users, verificationTokens } from "@/db/schema";
import { clientKey, firstIssue, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  token: z.string().trim().min(10).max(128),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

/** Completes a password reset using a valid, unexpired token. */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "reset"), 10, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: firstIssue(parsed.error) },
      { status: 400 }
    );
  }

  const { email, token, password } = parsed.data;
  const db = await getDb();
  const identifier = `reset:${email}`;

  const [record] = await db
    .select()
    .from(verificationTokens)
    .where(
      and(
        eq(verificationTokens.identifier, identifier),
        eq(verificationTokens.token, token),
        gt(verificationTokens.expires, new Date())
      )
    )
    .limit(1);

  if (!record) {
    return NextResponse.json(
      { ok: false, error: "This reset link is invalid or has expired. Request a new one." },
      { status: 400 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await db
    .update(users)
    .set({ passwordHash })
    .where(eq(users.email, email));
  await db
    .delete(verificationTokens)
    .where(eq(verificationTokens.identifier, identifier));

  return NextResponse.json({ ok: true });
}
