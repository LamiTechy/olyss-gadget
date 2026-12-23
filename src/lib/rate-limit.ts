import "server-only";

type Bucket = { count: number; resetAt: number };

type GlobalWithBuckets = typeof globalThis & {
  __olyssRateBuckets?: Map<string, Bucket>;
};

function buckets() {
  const g = globalThis as GlobalWithBuckets;
  if (!g.__olyssRateBuckets) g.__olyssRateBuckets = new Map();
  return g.__olyssRateBuckets;
}

/**
 * Small in-memory limiter for public POST endpoints (per warm serverless
 * instance). Good enough as a first line of defence against form spam.
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): { ok: boolean; retryAfterSeconds: number } {
  const store = buckets();
  const now = Date.now();
  const bucket = store.get(key);

  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSeconds: 0 };
  }

  if (bucket.count >= limit) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return { ok: true, retryAfterSeconds: 0 };
}

export function clientKey(request: Request, scope: string) {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "local";
  return `${scope}:${ip}`;
}

export function tooManyRequests(retryAfterSeconds: number) {
  return new Response(
    JSON.stringify({
      ok: false,
      error: `Too many requests. Try again in ${retryAfterSeconds} seconds.`,
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(retryAfterSeconds),
      },
    }
  );
}

/** First zod issue as a friendly message. */
export function firstIssue(error: {
  issues: { message: string }[];
}): string {
  return error.issues[0]?.message ?? "Please check your details and try again";
}
