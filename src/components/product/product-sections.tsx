import Image from "next/image";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Info,
  ShieldCheck,
} from "lucide-react";
import { Stars } from "@/components/ui/stars";
import { QuestionForm, ReviewForm } from "@/components/product/product-forms";
import { FREE_DELIVERY_THRESHOLD, deliveryZones } from "@/lib/site";
import { initials, naira, pluralize } from "@/lib/utils";
import type {
  ProductDetail,
  ProductQuestion,
  ProductReview,
  SpecGroup,
} from "@/lib/catalogue";

export function Breadcrumbs({ product }: { product: ProductDetail }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-1.5 text-xs text-ink-3"
    >
      <Link href="/" className="transition hover:text-ink">
        Home
      </Link>
      <ChevronRight className="h-3 w-3" aria-hidden />
      <Link
        href={`/shop?category=${product.categorySlug}`}
        className="transition hover:text-ink"
      >
        {product.categoryName}
      </Link>
      <ChevronRight className="h-3 w-3" aria-hidden />
      <span className="font-medium text-ink-2" aria-current="page">
        {product.name}
      </span>
    </nav>
  );
}

export function KeySpecs({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="key-specs-heading">
      <h2
        id="key-specs-heading"
        className="font-display text-xl font-bold text-ink"
      >
        Key specs
      </h2>
      <ul className="mt-3 space-y-2">
        {items.map((spec) => (
          <li
            key={spec}
            className="flex items-start gap-2 text-sm leading-relaxed text-ink-2"
          >
            <Check
              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
              aria-hidden
            />
            <span>{spec}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ProductDescription({ product }: { product: ProductDetail }) {
  if (!product.summary && !product.description) return null;
  return (
    <section aria-labelledby="about-heading">
      <h2
        id="about-heading"
        className="font-display text-xl font-bold text-ink"
      >
        About this gadget
      </h2>
      {product.summary && (
        <p className="mt-3 text-base font-medium leading-relaxed text-ink">
          {product.summary}
        </p>
      )}
      {product.description && (
        <p className="mt-2 text-sm leading-relaxed text-ink-2">
          {product.description}
        </p>
      )}
    </section>
  );
}

export function SpecsTable({ specs }: { specs: SpecGroup[] }) {
  if (specs.length === 0) return null;
  return (
    <section className="mt-10" aria-labelledby="specs-heading">
      <h2
        id="specs-heading"
        className="font-display text-xl font-bold text-ink"
      >
        Specifications
      </h2>
      <div className="mt-3 space-y-5">
        {specs.map((group) => (
          <div
            key={group.group}
            className="overflow-hidden rounded-2xl border border-line bg-raised"
          >
            <h3 className="border-b border-line bg-sunken px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-ink-2">
              {group.group}
            </h3>
            <dl className="divide-y divide-line">
              {group.items.map((item) => (
                <div
                  key={item.label}
                  className="flex items-start justify-between gap-4 px-4 py-2.5 text-sm"
                >
                  <dt className="text-ink-3">{item.label}</dt>
                  <dd className="text-right font-medium text-ink">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}

function TrustLine({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-2xl border border-line bg-raised p-4">
      <p className="flex items-center gap-2 text-sm font-bold text-ink">
        <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
        {label}
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{text}</p>
    </div>
  );
}

export function TrustBlock({ product }: { product: ProductDetail }) {
  const hasAnything =
    product.batteryHealth != null ||
    (product.inspection && product.inspection.length > 0) ||
    !!product.networkLock ||
    !!product.accountLock;
  if (!hasAnything) return null;

  return (
    <section className="mt-10" aria-labelledby="trust-heading">
      <h2
        id="trust-heading"
        className="font-display text-xl font-bold text-ink"
      >
        Condition &amp; trust
      </h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {product.batteryHealth != null && (
          <div className="rounded-2xl border border-line bg-raised p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-ink">Battery health</p>
              <span className="tnum text-sm font-bold text-success">
                {product.batteryHealth}%
              </span>
            </div>
            <div
              className="mt-2 h-2 overflow-hidden rounded-full bg-sunken"
              role="img"
              aria-label={`Battery health ${product.batteryHealth} percent`}
            >
              <div
                className="h-full rounded-full bg-success"
                style={{ width: `${product.batteryHealth}%` }}
              />
            </div>
          </div>
        )}
        {product.networkLock && (
          <TrustLine label="Network lock" text={product.networkLock} />
        )}
        {product.accountLock && (
          <TrustLine label="Account lock" text={product.accountLock} />
        )}
        {product.inspection && product.inspection.length > 0 && (
          <div className="rounded-2xl border border-line bg-raised p-4 sm:col-span-2">
            <p className="text-sm font-bold text-ink">
              Inspection checklist
            </p>
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {product.inspection.map((line) => (
                <li
                  key={line.label}
                  className="flex items-start gap-2 text-sm text-ink-2"
                >
                  {line.status === "pass" ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-success"
                      aria-hidden
                    />
                  ) : (
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                      aria-hidden
                    />
                  )}
                  <span>{line.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

export function DeliverySection() {
  return (
    <section className="mt-10" aria-labelledby="delivery-heading">
      <h2
        id="delivery-heading"
        className="font-display text-xl font-bold text-ink"
      >
        Delivery across Nigeria
      </h2>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-raised">
        {deliveryZones.map((zone) => (
          <li
            key={zone.id}
            className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
          >
            <div className="min-w-0">
              <p className="font-semibold text-ink">{zone.name}</p>
              <p className="text-xs text-ink-3">
                {zone.eta} · cutoff {zone.cutoff}
                {zone.cod ? " · cash on delivery" : ""}
              </p>
            </div>
            <span className="tnum shrink-0 font-bold text-ink">
              {zone.fee === 0 ? "Free" : naira(zone.fee)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-3">
        Free delivery on orders over {naira(FREE_DELIVERY_THRESHOLD)}.
      </p>
    </section>
  );
}

export function ReviewsSection({
  product,
  reviews,
}: {
  product: ProductDetail;
  reviews: ProductReview[];
}) {
  return (
    <section className="mt-10" aria-labelledby="reviews-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2
          id="reviews-heading"
          className="font-display text-xl font-bold text-ink"
        >
          Reviews
        </h2>
        {product.reviewCount > 0 && (
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-raised px-4 py-2.5">
            <span className="tnum font-display text-3xl font-extrabold text-ink">
              {product.rating.toFixed(1)}
            </span>
            <div>
              <Stars value={product.rating} />
              <p className="text-xs text-ink-3">
                {product.reviewCount}{" "}
                {pluralize(product.reviewCount, "review")}
              </p>
            </div>
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <p className="mt-4 text-sm text-ink-3">
          No reviews yet for this gadget.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="rounded-2xl border border-line bg-raised p-4"
            >
              <div className="flex items-start gap-3">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent"
                  aria-hidden
                >
                  {initials(review.authorName)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="text-sm font-bold text-ink">
                      {review.authorName}
                      {review.authorLocation && (
                        <span className="font-normal text-ink-3">
                          {" "}
                          · {review.authorLocation}
                        </span>
                      )}
                    </p>
                    <time
                      className="text-xs text-ink-3"
                      dateTime={review.createdAt}
                    >
                      {new Date(review.createdAt).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Stars value={review.rating} size="h-3.5 w-3.5" />
                    {review.title && (
                      <p className="text-sm font-semibold text-ink">
                        {review.title}
                      </p>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                    {review.body}
                  </p>
                  {review.photos.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-2">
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
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        <ReviewForm productId={product.id} />
      </div>
    </section>
  );
}

export function QuestionsSection({
  productId,
  items,
}: {
  productId: string;
  items: ProductQuestion[];
}) {
  return (
    <section className="mt-10" aria-labelledby="qa-heading">
      <h2 id="qa-heading" className="font-display text-xl font-bold text-ink">
        Questions &amp; answers
      </h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-ink-3">
          No questions yet. Ask below and Olyss will answer.
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded-2xl border border-line bg-raised p-4"
            >
              <p className="flex items-start gap-2 text-sm font-semibold text-ink">
                <HelpCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                  aria-hidden
                />
                <span>
                  {item.question}
                  {item.askedBy && (
                    <span className="ml-1 font-normal text-ink-3">
                      — {item.askedBy}
                    </span>
                  )}
                </span>
              </p>
              {item.answer ? (
                <p className="mt-2 rounded-xl bg-sunken px-3 py-2 text-sm leading-relaxed text-ink-2">
                  <strong className="text-ink">Olyss: </strong>
                  {item.answer}
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-ink-3">
                  Awaiting an answer from Olyss.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        <QuestionForm productId={productId} />
      </div>
    </section>
  );
}
