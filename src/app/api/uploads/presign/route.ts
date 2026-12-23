import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth-helpers";
import { presignPut, r2Configured } from "@/lib/r2";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const ALLOWED_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
} as const;

const bodySchema = z.object({
  kind: z.enum(["product", "trade-in", "review"]),
  contentType: z.string().refine((t) => t in ALLOWED_TYPES, "Unsupported file type"),
  size: z
    .number()
    .int()
    .min(1, "File is empty")
    .max(8 * 1024 * 1024, "File must be 8MB or smaller"),
});

/**
 * Issues a short-lived presigned PUT URL so the browser can upload a file
 * straight to Cloudflare R2. Type and size are validated here on the server;
 * product uploads require an admin session.
 */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "presign"), 30, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  if (!r2Configured) {
    return NextResponse.json(
      { ok: false, error: "Image uploads are not set up yet. Paste an image URL instead." },
      { status: 503 }
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid upload" },
      { status: 400 }
    );
  }

  const { kind, contentType, size } = parsed.data;

  if (kind === "product") {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "Admin access required" },
        { status: 403 }
      );
    }
  }

  const ext = ALLOWED_TYPES[contentType as keyof typeof ALLOWED_TYPES];
  const now = new Date();
  const folder = kind === "trade-in" ? "trade-ins" : kind === "review" ? "reviews" : "products";
  const key = `${folder}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomBytes(10).toString("hex")}.${ext}`;

  const signed = await presignPut(key, contentType, 300);
  if (!signed) {
    return NextResponse.json(
      { ok: false, error: "Could not sign the upload. Please try again." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    uploadUrl: signed.uploadUrl,
    publicUrl: signed.publicUrl,
    key: signed.key,
    contentType,
    size,
    expiresIn: 300,
  });
}
