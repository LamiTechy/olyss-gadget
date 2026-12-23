import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { Star } from "lucide-react";
import { PageHeader } from "@/components/content/page-header";
import { Stars } from "@/components/ui/stars";
import { Skeleton } from "@/components/ui/skeleton";
import { listReviewWall } from "@/lib/catalogue";
import { initials, pluralize } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Customer reviews",
  description:
    "Real reviews from Olyss Gadget customers across Nigeria — phones, tablets, smartwatches and audio, with photos and ratings.",
  alternates: { canonical: "/reviews" },
};

export default function ReviewsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-12">
      <PageHeader
        eyebrow="Reviews wall"
        title="What customers say"
        intro="Reviews come from verified buyers and are checked before they are published. We never edit the words."
      />
      <Suspense fallback={<ReviewsSkeleton />}>
        <ReviewWall />
      </Suspense>
    </div>
  );
}

function ReviewsSkeleton() {
  return (
    <div aria-hidden className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-48 rounded-2xl" />
      ))}
    </div>
  );
}

async function ReviewWall() {
  await io();
  const reviews = await listReviewWall(36);

  if (reviews.length === 0) {
    return (
      <p className="mt-6 rounded-2xl border border-line bg-raised p-6 text-sm text-ink-2">
        No reviews yet — be the first to review a gadget you bought.
      </p>
    );
  }

  const average =
    reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-raised p-4">
        <span className="tnum font-display text-4xl font-extrabold text-ink">
          {average.toFixed(1)}
        </span>
        <div>
          <Stars value={average} />
          <p className="mt-0.5 text-xs text-ink-3">
            From {reviews.length} {pluralize(reviews.length, "review")}
          </p>
        </div>
      </div>

      <ul className="mt-5 columns-1 gap-4 sm:columns-2 lg:columns-3">
        {reviews.map((review) => (
          <li key={review.id} className="mb-4 break-inside-avoid">
            <article className="rounded-2xl border border-line bg-raised p-4">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent"
                >
                  {initials(review.authorName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink">
                    {review.authorName}
                    {review.authorLocation && (
                      <span className="font-normal text-ink-3">
                        {" "}· {review.authorLocation}
                      </span>
                    )}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <Stars value={review.rating} size="h-3.5 w-3.5" />
                    <span className="sr-only">{review.rating} out of 5 stars</span>
                  </div>
                </div>
              </div>
              {review.title && (
                <p className="mt-2.5 text-sm font-semibold text-ink">
                  {review.title}
                </p>
              )}
              <p className="mt-1 text-sm leading-relaxed text-ink-2">
                {review.body}
              </p>
              {review.photos.length > 0 && (
                <ul className="mt-2.5 flex flex-wrap gap-2">
                  {review.photos.map((photo) => (
                    <li
                      key={photo}
                      className="relative h-16 w-16 overflow-hidden rounded-lg bg-sunken"
                    >
                      <Image
                        src={photo}
                        alt={`Photo from ${review.authorName}'s review`}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href={`/product/${review.productSlug}`}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                <Star className="h-3 w-3 fill-current" aria-hidden />
                {review.productName}
              </Link>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
