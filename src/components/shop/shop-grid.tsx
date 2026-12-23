"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import type { ProductCardData } from "@/lib/catalogue";

/**
 * Product grid with infinite scroll. Page one is server-rendered; more pages
 * stream in from /api/catalogue as the sentinel scrolls into view. A "Load
 * more" button stays as a keyboard / no-JS-intersection fallback.
 */
export function ShopGrid({
  initialItems,
  initialPage,
  pageCount,
  queryString,
}: {
  initialItems: ProductCardData[];
  initialPage: number;
  pageCount: number;
  queryString: string;
}) {
  const [items, setItems] = useState(initialItems);
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const hasMore = page < pageCount;

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    setFailed(false);
    try {
      const qs = queryString ? `${queryString}&page=${page + 1}` : `page=${page + 1}`;
      const res = await fetch(`/api/catalogue?${qs}`);
      if (!res.ok) throw new Error("request failed");
      const data = (await res.json()) as {
        items?: ProductCardData[];
        page?: number;
      };
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...(data.items ?? []).filter((p) => !seen.has(p.id))];
      });
      setPage(data.page ?? page + 1);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [hasMore, loading, page, queryString]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: "400px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  return (
    <>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {items.map((product) => (
          <li key={product.id} className="animate-rise">
            <ProductCard product={product} />
          </li>
        ))}
      </ul>

      {hasMore && (
        <div ref={sentinelRef} className="mt-6 flex flex-col items-center gap-2">
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-ink-3" role="status">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Loading more gadgets…
            </p>
          ) : (
            <button
              type="button"
              onClick={() => void loadMore()}
              className="inline-flex h-11 items-center rounded-xl border border-line-strong bg-raised px-6 text-sm font-semibold text-ink transition hover:bg-sunken"
            >
              {failed ? "Could not load more — try again" : "Load more gadgets"}
            </button>
          )}
        </div>
      )}

      {!hasMore && items.length > 0 && (
        <p className="mt-6 text-center text-xs text-ink-3">
          You&apos;ve seen all {items.length} gadgets in this view.
        </p>
      )}
    </>
  );
}
