import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { shopHref, type ShopParams } from "@/components/shop/url";
import { cn } from "@/lib/utils";

function pageWindow(page: number, pageCount: number) {
  const start = Math.max(1, Math.min(page - 2, pageCount - 4));
  const end = Math.min(pageCount, start + 4);
  const nums: (number | "gap")[] = [];
  if (start > 1) {
    nums.push(1);
    if (start > 2) nums.push("gap");
  }
  for (let n = start; n <= end; n++) nums.push(n);
  if (end < pageCount) {
    if (end < pageCount - 1) nums.push("gap");
    nums.push(pageCount);
  }
  return nums;
}

export function Pagination({
  params,
  page,
  pageCount,
}: {
  params: ShopParams;
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex items-center justify-center gap-1.5"
    >
      {page > 1 ? (
        <Link
          href={shopHref(params, { page: page - 1 })}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-raised px-3 text-sm font-semibold text-ink transition hover:border-accent"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Prev</span>
        </Link>
      ) : (
        <span
          aria-hidden
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-raised px-3 text-sm font-semibold text-ink-3 opacity-50"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Prev</span>
        </span>
      )}

      {pageWindow(page, pageCount).map((n, i) =>
        n === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-ink-3" aria-hidden>
            …
          </span>
        ) : n === page ? (
          <span
            key={n}
            aria-current="page"
            className="tnum grid h-9 w-9 place-items-center rounded-lg bg-accent text-sm font-bold text-accent-contrast"
          >
            {n}
          </span>
        ) : (
          <Link
            key={n}
            href={shopHref(params, { page: n })}
            className="tnum grid h-9 w-9 place-items-center rounded-lg border border-line bg-raised text-sm font-semibold text-ink-2 transition hover:border-accent hover:text-ink"
          >
            {n}
          </Link>
        )
      )}

      {page < pageCount ? (
        <Link
          href={shopHref(params, { page: page + 1 })}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-raised px-3 text-sm font-semibold text-ink transition hover:border-accent"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <span
          aria-hidden
          className={cn(
            "inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-raised px-3 text-sm font-semibold text-ink-3 opacity-50"
          )}
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}
