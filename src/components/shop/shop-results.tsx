import Link from "next/link";
import { io } from "next/cache";
import { SearchX } from "lucide-react";
import { ActiveFilters } from "@/components/shop/active-filters";
import { FilterPanel } from "@/components/shop/filter-panel";
import { ShopGrid } from "@/components/shop/shop-grid";
import { SortSelect } from "@/components/shop/sort-select";
import {
  SHOP_PAGE_SIZE,
  parseShopParams,
  shopQueryString,
  toFilters,
} from "@/components/shop/url";
import {
  getFacets,
  listCategories,
  listProducts,
} from "@/lib/catalogue";
import { pluralize } from "@/lib/utils";

export async function ShopResults({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await io();
  const sp = await searchParams;
  let params = parseShopParams(sp);

  let list = await listProducts(toFilters(params, SHOP_PAGE_SIZE));

  // Page beyond the last one (e.g. a stale bookmark) — fall back to the last
  // page instead of showing an empty "no matches" state.
  if (list.total > 0 && list.items.length === 0 && params.page > list.pageCount) {
    params = { ...params, page: list.pageCount };
    list = await listProducts(toFilters(params, SHOP_PAGE_SIZE));
  }

  const [facets, categories] = await Promise.all([
    getFacets(toFilters(params)),
    listCategories(),
  ]);

  const activeCategory = params.category
    ? categories.find((c) => c.slug === params.category)
    : undefined;

  return (
    <div className="mt-5 grid gap-6 lg:grid-cols-[246px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <div className="rail sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl border border-line bg-raised p-4">
          <FilterPanel params={params} categories={categories} facets={facets} />
        </div>
      </aside>

      <div className="min-w-0">
        <details className="mb-4 overflow-hidden rounded-2xl border border-line bg-raised lg:hidden">
          <summary className="cursor-pointer select-none px-4 py-3 text-sm font-bold text-ink">
            Filters
          </summary>
          <div className="max-h-[65dvh] overflow-y-auto border-t border-line p-4">
            <FilterPanel params={params} categories={categories} facets={facets} />
          </div>
        </details>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-2">
            <span className="tnum font-bold text-ink">{list.total}</span>{" "}
            {pluralize(list.total, "gadget")}
            {params.q && (
              <>
                {" "}
                for{" "}
                <span className="font-semibold text-ink">“{params.q}”</span>
              </>
            )}
            {activeCategory && !params.q && (
              <>
                {" "}
                in{" "}
                <span className="font-semibold text-ink">{activeCategory.name}</span>
              </>
            )}
          </p>
          <SortSelect value={params.sort} hasQuery={!!params.q} />
        </div>

        <ActiveFilters
          params={params}
          categories={categories}
          facets={facets}
        />

        {list.items.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-line-strong bg-sunken px-6 py-12 text-center">
            <SearchX className="mx-auto h-8 w-8 text-ink-3" aria-hidden />
            <p className="mt-3 font-display text-base font-bold text-ink">
              No gadgets match those filters
            </p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-ink-2">
              Try clearing a filter, widening the price range, or searching for
              something else.
            </p>
            <Link
              href="/shop"
              className="mt-4 inline-flex h-10 items-center rounded-xl bg-accent px-5 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong active:scale-[0.98]"
            >
              Clear all filters
            </Link>
          </div>
        ) : (
          <ShopGrid
            key={shopQueryString(params) + `:${list.page}`}
            initialItems={list.items}
            initialPage={list.page}
            pageCount={list.pageCount}
            queryString={shopQueryString(params)}
          />
        )}
      </div>
    </div>
  );
}
