"use client";

/** Upload an image file to Cloudflare R2 through a presigned URL. */
export async function uploadImage(
  file: File,
  kind: "product" | "trade-in" | "review"
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!file.type.startsWith("image/")) {
    return { ok: false, error: "Only image files are allowed" };
  }
  if (file.size > 8 * 1024 * 1024) {
    return { ok: false, error: "Image must be 8MB or smaller" };
  }

  try {
    const presign = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, contentType: file.type, size: file.size }),
    });
    const data = (await presign.json().catch(() => null)) as {
      ok?: boolean;
      uploadUrl?: string;
      publicUrl?: string;
      error?: string;
    } | null;
    if (!presign.ok || !data?.ok || !data.uploadUrl || !data.publicUrl) {
      return { ok: false, error: data?.error ?? "Upload failed" };
    }

    const put = await fetch(data.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!put.ok) {
      return { ok: false, error: "Upload failed. Check your connection and try again." };
    }
    return { ok: true, url: data.publicUrl };
  } catch {
    return { ok: false, error: "Upload failed. Check your connection and try again." };
  }
}
