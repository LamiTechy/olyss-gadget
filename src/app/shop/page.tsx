import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopResults } from "@/components/shop/shop-results";
import { ShopSkeleton } from "@/components/shop/shop-skeleton";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Shop phones, tablets, smartwatches and audio at Olyss Gadget — brand new, UK used and refurbished with clear condition grades and warranty.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage({
  searchParams,
}: PageProps<"/shop">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-10">
      <header className="mt-4">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          Shop gadgets
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-2">
          Phones, tablets, smartwatches and audio — new, UK used and
          refurbished, inspected in Lagos.
        </p>
      </header>

      <Suspense fallback={<ShopSkeleton />}>
        <ShopResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
