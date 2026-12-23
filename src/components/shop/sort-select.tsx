"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { ProductSort } from "@/lib/catalogue";
import { parseShopParams, shopHref } from "@/components/shop/url";

export function SortSelect({
  value,
  hasQuery,
}: {
  value: ProductSort;
  hasQuery: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only sm:not-sr-only sm:font-semibold sm:text-ink">
        Sort by
      </span>
      <select
        value={value}
        onChange={(e) => {
          const params = parseShopParams(
            Object.fromEntries(searchParams.entries())
          );
          router.replace(
            shopHref(params, { sort: e.target.value as ProductSort, page: 1 })
          );
        }}
        className="h-10 cursor-pointer rounded-xl border border-line bg-raised px-3 text-sm font-semibold text-ink transition hover:border-line-strong focus:outline-none focus:ring-2 focus:ring-accent"
      >
        {hasQuery && <option value="relevance">Relevance</option>}
        <option value="bestselling">Most popular</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
        <option value="newest">Newest first</option>
      </select>
    </label>
  );
}
