import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { sendWelcomeEmail } from "@/lib/email";
import { clientKey, firstIssue, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const bodySchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
});

/** Create a customer account (email + password). */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "register"), 8, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: firstIssue(parsed.error) },
      { status: 400 }
    );
  }

  const { name, email, phone, password } = parsed.data;
  const db = await getDb();
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing) {
    return NextResponse.json(
      { ok: false, error: "An account with this email already exists. Sign in instead." },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const id = `usr_${randomBytes(10).toString("hex")}`;

  await db.insert(users).values({
    id,
    name,
    email,
    phone: phone || null,
    passwordHash,
    role: "customer",
    emailVerified: new Date(),
  });

  void sendWelcomeEmail(email, name).catch(() => null);

  return NextResponse.json({ ok: true });
}
