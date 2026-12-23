import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { count, desc, eq } from "drizzle-orm";
import { MessageCircle, ShieldQuestion } from "lucide-react";
import { getDb } from "@/db";
import { products, questions, reviews } from "@/db/schema";
import { answerQuestion, moderateReview } from "@/app/admin/actions";
import {
  AdminNotice,
  Panel,
  pickParam,
  smallInputClass,
  smallLabelClass,
  submitClass,
} from "@/components/admin/ui";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Stars } from "@/components/ui/stars";

export const metadata: Metadata = { title: "Reviews & Q&A" };

type Search = Record<string, string | string[] | undefined>;

export default function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <ReviewsAdmin searchParams={searchParams} />
    </Suspense>
  );
}

const FILTERS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "hidden", label: "Hidden" },
  { key: "all", label: "All" },
] as const;

const REVIEW_TONES = {
  pending: "warning",
  approved: "success",
  hidden: "neutral",
} as const;

type ReviewStatus = keyof typeof REVIEW_TONES;

function formatDate(d: Date) {
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

async function ReviewsAdmin({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const requested = pickParam(sp, "status");
  const status = (FILTERS.some((f) => f.key === requested)
    ? requested
    : "pending") as ReviewStatus | "all";

  const db = await getDb();
  const [reviewRows, questionRows, pendingRow] = await Promise.all([
    db
      .select({
        review: reviews,
        productName: products.name,
        productSlug: products.slug,
      })
      .from(reviews)
      .innerJoin(products, eq(reviews.productId, products.id))
      .where(status === "all" ? undefined : eq(reviews.status, status))
      .orderBy(desc(reviews.createdAt))
      .limit(200),
    db
      .select({
        question: questions,
        productName: products.name,
        productSlug: products.slug,
      })
      .from(questions)
      .innerJoin(products, eq(questions.productId, products.id))
      .orderBy(desc(questions.createdAt))
      .limit(100),
    db.select({ n: count() }).from(reviews).where(eq(reviews.status, "pending")),
  ]);

  const pendingCount = Number(pendingRow[0]?.n ?? 0);
  const unanswered = questionRows.filter((q) => !q.question.answer);

  return (
    <div className="space-y-4">
      <AdminNotice
        ok={pickParam(sp, "ok") || undefined}
        error={pickParam(sp, "error") || undefined}
      />

      <Panel
        title="Customer reviews"
        description={
          pendingCount > 0
            ? `${pendingCount} ${pendingCount === 1 ? "review" : "reviews"} waiting for approval. Approving updates the product star rating immediately.`
            : "Approving a review updates the product star rating immediately."
        }
        actions={
          <nav aria-label="Review filters" className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <Link
                key={f.key}
                href={`/admin/reviews?status=${f.key}`}
                aria-current={status === f.key ? "page" : undefined}
                className={
                  status === f.key
                    ? "inline-flex h-8 items-center rounded-lg bg-inverse px-3 text-xs font-bold text-ink-inverse"
                    : "inline-flex h-8 items-center rounded-lg border border-line bg-raised px-3 text-xs font-semibold text-ink-2 transition hover:text-ink"
                }
              >
                {f.label}
              </Link>
            ))}
          </nav>
        }
      >
        <div className="space-y-3">
          {reviewRows.map(({ review, productName, productSlug }) => {
            const photos = Array.isArray(review.photos)
              ? (review.photos as string[]).filter((u) => typeof u === "string")
              : [];
            return (
              <article
                key={review.id}
                className="rounded-xl border border-line bg-surface p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Stars value={review.rating} />
                    {review.title && (
                      <p className="mt-1 font-semibold text-ink">{review.title}</p>
                    )}
                    <p className="text-xs text-ink-2">
                      {review.authorName}
                      {review.authorLocation ? ` · ${review.authorLocation}` : ""} ·{" "}
                      <span className="tnum">{formatDate(review.createdAt)}</span> ·{" "}
                      <Link
                        href={`/product/${productSlug}`}
                        className="font-semibold text-accent hover:underline"
                      >
                        {productName}
                      </Link>
                    </p>
                  </div>
                  <Badge tone={REVIEW_TONES[review.status as ReviewStatus]}>
                    {review.status}
                  </Badge>
                </div>

                <p className="mt-2 text-sm leading-relaxed text-ink-2">{review.body}</p>

                {photos.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {photos.map((url) => (
                      <li
                        key={url}
                        className="relative h-16 w-16 overflow-hidden rounded-lg bg-sunken"
                      >
                        <Image
                          src={url}
                          alt="Customer photo"
                          fill
                          sizes="64px"
                          unoptimized={!url.startsWith("/")}
                          className="object-cover"
                        />
                      </li>
                    ))}
                  </ul>
                )}

                <form action={moderateReview} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={review.id} />
                  <label>
                    <span className={smallLabelClass}>Status</span>
                    <select
                      name="status"
                      defaultValue={review.status}
                      className={`${smallInputClass} mt-1 w-36 cursor-pointer`}
                    >
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="hidden">Hidden</option>
                    </select>
                  </label>
                  <button type="submit" className={submitClass}>
                    Update review
                  </button>
                </form>
              </article>
            );
          })}
          {reviewRows.length === 0 && (
            <p className="text-sm text-ink-3">
              {status === "pending"
                ? "Nothing waiting — every review has been handled."
                : "No reviews with this status."}
            </p>
          )}
        </div>
      </Panel>

      <Panel
        title="Questions & answers"
        description={`${questionRows.length} ${questionRows.length === 1 ? "question" : "questions"} · ${unanswered.length} unanswered. Answers appear on the product page.`}
      >
        <div className="space-y-3">
          {questionRows.map(({ question, productName, productSlug }) => (
            <article
              key={question.id}
              className="rounded-xl border border-line bg-surface p-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="flex min-w-0 items-start gap-2 text-sm font-semibold text-ink">
                  <ShieldQuestion
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    aria-hidden
                  />
                  <span>
                    {question.question}
                    <span className="mt-0.5 block text-xs font-normal text-ink-2">
                      {question.askedBy ? `${question.askedBy} · ` : ""}
                      <span className="tnum">{formatDate(question.createdAt)}</span> ·{" "}
                      <Link
                        href={`/product/${productSlug}`}
                        className="font-semibold text-accent hover:underline"
                      >
                        {productName}
                      </Link>
                    </span>
                  </span>
                </p>
                <Badge tone={question.answer ? "success" : "warning"}>
                  {question.answer ? "Answered" : "Unanswered"}
                </Badge>
              </div>

              <form action={answerQuestion} className="mt-3 space-y-2">
                <input type="hidden" name="id" value={question.id} />
                <label>
                  <span className={smallLabelClass}>Your answer</span>
                  <textarea
                    name="answer"
                    rows={3}
                    defaultValue={question.answer ?? ""}
                    className={`${smallInputClass} mt-1 h-auto py-2`}
                    placeholder="Yes — every unit is tested and comes with a 6-month warranty."
                  />
                </label>
                <div className="flex items-center gap-3">
                  <button type="submit" className={submitClass}>
                    {question.answer ? "Update answer" : "Publish answer"}
                  </button>
                  {question.answeredAt && (
                    <span className="text-xs text-ink-3">
                      Answered {formatDate(question.answeredAt)}
                    </span>
                  )}
                </div>
              </form>
            </article>
          ))}
          {questionRows.length === 0 && (
            <p className="text-sm text-ink-3">No questions yet.</p>
          )}
        </div>
      </Panel>

      <p className="flex items-center gap-2 text-xs text-ink-3">
        <MessageCircle className="h-3.5 w-3.5" aria-hidden />
        Hidden reviews stay in the database — switch them back to Approved any time.
      </p>
    </div>
  );
}
