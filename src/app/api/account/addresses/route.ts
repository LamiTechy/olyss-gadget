import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { addresses } from "@/db/schema";
import { getSessionUser } from "@/lib/auth-helpers";

const bodySchema = z.object({
  label: z.string().trim().min(1).max(20).default("Home"),
  line1: z.string().trim().min(3, "Enter your street address").max(160),
  line2: z.string().trim().max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter your city or area").max(80),
  state: z.string().trim().min(2).max(60).default("Lagos"),
  zone: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  isDefault: z.boolean().optional(),
});

/** List the signed-in customer's saved addresses. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in first" }, { status: 401 });
  const db = await getDb();
  const rows = await db.select().from(addresses).where(eq(addresses.userId, user.id));
  return NextResponse.json({ ok: true, addresses: rows });
}

/** Add a saved address (ownership always comes from the session). */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in first" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Check the address" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const db = await getDb();

  if (data.isDefault) {
    await db
      .update(addresses)
      .set({ isDefault: false })
      .where(eq(addresses.userId, user.id));
  }

  const [created] = await db
    .insert(addresses)
    .values({
      id: `adr_${randomBytes(8).toString("hex")}`,
      userId: user.id,
      label: data.label,
      line1: data.line1,
      line2: data.line2 || null,
      city: data.city,
      state: data.state,
      zone: data.zone || null,
      phone: data.phone || null,
      isDefault: data.isDefault ?? false,
    })
    .returning();

  return NextResponse.json({ ok: true, address: created });
}

/** Remove one of the signed-in customer's addresses (ownership checked). */
export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in first" }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ ok: false, error: "Missing id" }, { status: 400 });

  const db = await getDb();
  await db
    .delete(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, user.id)));

  return NextResponse.json({ ok: true });
}
