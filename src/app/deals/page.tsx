import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { BadgePercent, Sparkles, Timer, Zap } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { ProductRow } from "@/components/home/product-row";
import { FlashCountdown } from "@/components/home/flash-countdown";
import { BundleCard } from "@/components/deals/bundle-card";
import { RowSkeleton, Skeleton } from "@/components/ui/skeleton";
import {
  getBundles,
  getClearance,
  getFlashSale,
  getOnSale,
} from "@/lib/catalogue";
import { naira } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Deals & flash sales",
  description:
    "Flash sales, gadget bundles, limited-time offers and clearance units at Olyss Gadget — genuine phones, tablets, smartwatches and audio at fair prices.",
  alternates: { canonical: "/deals" },
};

export default function DealsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12">
      <header className="relative mt-4 overflow-hidden rounded-2xl bg-inverse px-6 py-8 text-ink-inverse sm:px-10 sm:py-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-deal/40 blur-3xl"
        />
        <div className="relative max-w-xl">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-deal">
            <Zap className="h-4 w-4 fill-current" aria-hidden />
            Deals
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Real markdowns. No fake countdowns.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-inverse/75">
            Flash sales, bundles, limited-time offers and clearance units — all
            genuine stock, all with clear condition grades.
          </p>
        </div>
      </header>

      <Suspense fallback={<RowSkeleton withHeader={false} />}>
        <FlashDeals />
      </Suspense>

      <Suspense fallback={<DealsSkeleton />}>
        <BundleDeals />
      </Suspense>

      <Suspense fallback={<DealsSkeleton />}>
        <OnSaleDeals />
      </Suspense>

      <Suspense fallback={<DealsSkeleton />}>
        <ClearanceDeals />
      </Suspense>
    </div>
  );
}

async function FlashDeals() {
  await io();
  const flash = await getFlashSale();
  if (!flash || flash.products.length === 0) return null;

  return (
    <section
      aria-label={flash.title}
      className="mt-8 rounded-2xl border border-deal/35 bg-deal/5 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-deal text-ink">
            <Timer className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold leading-tight text-ink">
              {flash.title}
            </h2>
            <p className="text-xs leading-snug text-ink-2">
              {flash.subtitle ?? `Save ${flash.percentOff}% — while stocks last`}
            </p>
          </div>
        </div>
        <FlashCountdown endsAt={flash.endsAt} />
      </div>
      <ProductRow items={flash.products} className="mt-4" />
    </section>
  );
}

async function BundleDeals() {
  await io();
  const bundles = await getBundles();
  if (bundles.length === 0) return null;

  return (
    <section aria-labelledby="bundles-heading" className="mt-10">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 id="bundles-heading" className="font-display text-xl font-bold text-ink">
            Bundles
          </h2>
          <p className="text-sm text-ink-2">Pair your gadget and save.</p>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {bundles.map((bundle) => (
          <BundleCard key={bundle.id} bundle={bundle} />
        ))}
      </div>
    </section>
  );
}

async function OnSaleDeals() {
  await io();
  const items = await getOnSale(12);
  if (items.length === 0) return null;

  const biggest = Math.max(
    0,
    ...items.map((i) =>
      i.compareAtPrice ? Math.round(((i.compareAtPrice - i.price) / i.compareAtPrice) * 100) : 0
    )
  );

  return (
    <section aria-labelledby="sale-heading" className="mt-10">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="sale-heading" className="flex items-center gap-2 font-display text-xl font-bold text-ink">
            <BadgePercent className="h-5 w-5 text-deal" aria-hidden />
            On sale now
          </h2>
          <p className="text-sm text-ink-2">
            Limited-time offers — save up to {biggest}% while stock lasts.
          </p>
        </div>
        <Link href="/shop?sale=1" className="text-sm font-semibold text-accent hover:underline">
          See all in stock offers
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {items.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function ClearanceDeals() {
  await io();
  const items = await getClearance(8);
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="clearance-heading" className="mt-10">
      <div className="mb-3">
        <h2 id="clearance-heading" className="flex items-center gap-2 font-display text-xl font-bold text-ink">
          <Sparkles className="h-5 w-5 text-accent" aria-hidden />
          Clearance — open box &amp; refurbished
        </h2>
        <p className="text-sm text-ink-2">
          Inspected, graded and warrantied. Each unit lists its exact condition and
          battery health on the product page.
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {items.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-3">
        Prices from {naira(Math.min(...items.map((i) => i.price)))}. Stock is
        limited — clearance units go fast.
      </p>
    </section>
  );
}

function DealsSkeleton() {
  return (
    <div aria-hidden className="mt-10">
      <Skeleton className="h-6 w-44" />
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-72 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
