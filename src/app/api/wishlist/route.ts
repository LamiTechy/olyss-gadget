import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { savedItems } from "@/db/schema";
import { getSessionUser } from "@/lib/auth-helpers";

/** Signed-in wishlist: read the saved product slugs. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, slugs: [] }, { status: 401 });

  const db = await getDb();
  const rows = await db
    .select({ productId: savedItems.productId })
    .from(savedItems)
    .where(eq(savedItems.userId, user.id));
  return NextResponse.json({ ok: true, slugs: rows.map((r) => r.productId) });
}

const bodySchema = z.object({ slugs: z.array(z.string().max(40)).max(100) });

/** Sync the local wishlist to the account: server keeps the union. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in first" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid wishlist" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db
    .select({ productId: savedItems.productId })
    .from(savedItems)
    .where(eq(savedItems.userId, user.id));
  const existingSet = new Set(existing.map((r) => r.productId));
  const toAdd = [...new Set(parsed.data.slugs)].filter((s) => !existingSet.has(s));

  if (toAdd.length > 0) {
    await db
      .insert(savedItems)
      .values(toAdd.map((productId) => ({ userId: user.id, productId })))
      .onConflictDoNothing();
  }

  const merged = [...new Set([...existing.map((r) => r.productId), ...parsed.data.slugs])];
  return NextResponse.json({ ok: true, slugs: merged });
}
