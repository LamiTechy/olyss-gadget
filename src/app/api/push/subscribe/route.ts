import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { getSessionUser } from "@/lib/auth-helpers";
import { pushConfigured } from "@/lib/push";

const bodySchema = z.object({
  endpoint: z.string().url().max(700),
  keys: z.object({
    p256dh: z.string().min(10).max(300),
    auth: z.string().min(4).max(100),
  }),
});

/** Store a browser push subscription (tied to the user when signed in). */
export async function POST(request: Request) {
  if (!pushConfigured) {
    return NextResponse.json(
      { ok: false, error: "Push notifications are not configured on this store yet." },
      { status: 503 }
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid subscription" }, { status: 400 });
  }

  const user = await getSessionUser();
  const db = await getDb();
  await db
    .insert(pushSubscriptions)
    .values({
      id: `ps_${randomBytes(8).toString("hex")}`,
      endpoint: parsed.data.endpoint,
      keys: parsed.data.keys,
      userId: user?.id ?? null,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { keys: parsed.data.keys, userId: user?.id ?? null },
    });

  return NextResponse.json({ ok: true });
}

const deleteSchema = z.object({ endpoint: z.string().url().max(700) });

export async function DELETE(request: Request) {
  const parsed = deleteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const db = await getDb();
  await db
    .delete(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, parsed.data.endpoint));
  return NextResponse.json({ ok: true });
}
