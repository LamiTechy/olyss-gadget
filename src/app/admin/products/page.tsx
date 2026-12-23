import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { Download, Plus, Search, Upload } from "lucide-react";
import { getDb } from "@/db";
import { categories, products } from "@/db/schema";
import { archiveProduct, importProductsCsv } from "@/app/admin/actions";
import {
  AdminNotice,
  Panel,
  dangerBtnClass,
  ghostBtnClass,
  pickParam,
  smallInputClass,
  submitClass,
} from "@/components/admin/ui";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { conditionLabel, naira } from "@/lib/utils";

export const metadata: Metadata = { title: "Products" };

type Search = Record<string, string | string[] | undefined>;

export default function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <ProductsList searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductsList({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const q = pickParam(sp, "q").trim();
  const view = pickParam(sp, "view") || "active";

  const db = await getDb();
  const conds: SQL[] = [];
  if (view === "active") conds.push(eq(products.archived, false));
  if (view === "archived") conds.push(eq(products.archived, true));
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    conds.push(
      or(
        ilike(products.name, like),
        ilike(products.brand, like),
        ilike(products.slug, like)
      )!
    );
  }

  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      brand: products.brand,
      condition: products.condition,
      price: products.price,
      compareAtPrice: products.compareAtPrice,
      stock: products.stock,
      lowStockAt: products.lowStockAt,
      images: products.images,
      archived: products.archived,
      featured: products.featured,
      categoryName: categories.name,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(products.updatedAt))
    .limit(120);

  const tab = (value: string, label: string) => (
    <Link
      key={value}
      href={`/admin/products?view=${value}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
      className={
        view === value
          ? "rounded-lg bg-inverse px-3 py-1.5 text-xs font-bold text-ink-inverse"
          : "rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-2 hover:text-ink"
      }
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-4">
      <AdminNotice ok={pickParam(sp, "ok") || undefined} error={pickParam(sp, "error") || undefined} />

      <Panel
        title="Products"
        description={`${rows.length} shown${q ? ` for “${q}”` : ""}. Edit prices, variants, specs, images and stock.`}
        actions={
          <>
            <a href="/api/admin/products/export" className={ghostBtnClass}>
              <Download className="h-4 w-4" aria-hidden />
              Export CSV
            </a>
            <Link href="/admin/products/new" className={submitClass}>
              <Plus className="h-4 w-4" aria-hidden />
              Add product
            </Link>
          </>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <form method="get" className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-md">
            <input type="hidden" name="view" value={view} />
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
              <input
                name="q"
                defaultValue={q}
                placeholder="Search name, brand or slug"
                aria-label="Search products"
                className={`${smallInputClass} pl-8`}
              />
            </div>
            <button type="submit" className={submitClass}>
              Search
            </button>
          </form>
          <div className="flex gap-1.5">
            {tab("active", "Active")}
            {tab("archived", "Archived")}
            {tab("all", "All")}
          </div>
        </div>

        <details className="mt-3 rounded-xl border border-line bg-surface p-3">
          <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
            <Upload className="h-4 w-4 text-accent" aria-hidden />
            Bulk import products from CSV
          </summary>
          <form
            action={importProductsCsv}
            encType="multipart/form-data"
            className="mt-3 flex flex-wrap items-end gap-2 border-t border-line pt-3"
          >
            <div className="min-w-0 flex-1">
              <label htmlFor="csv-file" className="mb-1 block text-xs font-semibold text-ink-2">
                CSV file (columns: slug, name, brand, category, condition, price, compareAtPrice, stock, warrantyMonths, summary, tags, keySpecs, image1, image2, image3). Existing slugs are updated.
              </label>
              <input
                id="csv-file"
                type="file"
                name="file"
                accept=".csv,text/csv"
                required
                className="block w-full text-sm text-ink-2 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:text-sm file:font-semibold file:text-accent"
              />
            </div>
            <button type="submit" className={submitClass}>
              Import CSV
            </button>
          </form>
        </details>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[0.68rem] font-bold uppercase tracking-wider text-ink-3">
                <th className="pb-2">Product</th>
                <th className="pb-2">Category</th>
                <th className="pb-2">Condition</th>
                <th className="pb-2 text-right">Price</th>
                <th className="pb-2 text-right">Stock</th>
                <th className="pb-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => {
                const img = Array.isArray(row.images)
                  ? (row.images as { url?: string }[])[0]?.url
                  : undefined;
                return (
                  <tr key={row.id} className={row.archived ? "opacity-60" : undefined}>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-sunken">
                          {img && <Image src={img} alt="" fill sizes="44px" className="object-cover" />}
                        </span>
                        <span className="min-w-0">
                          <Link href={`/admin/products/${row.id}`} className="block max-w-[240px] truncate font-semibold text-ink hover:text-accent">
                            {row.name}
                          </Link>
                          <span className="block max-w-[240px] truncate text-xs text-ink-3">
                            {row.brand} · {row.slug}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-ink-2">{row.categoryName}</td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={row.condition === "new" ? "success" : "neutral"}>
                        {conditionLabel(row.condition)}
                      </Badge>
                      {row.featured && <Badge tone="accent" className="ml-1">Featured</Badge>}
                    </td>
                    <td className="tnum py-2.5 pr-3 text-right font-semibold text-ink">
                      {naira(row.price)}
                      {row.compareAtPrice && row.compareAtPrice > row.price && (
                        <span className="block text-xs font-normal text-ink-3 line-through">
                          {naira(row.compareAtPrice)}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      <Badge tone={row.stock <= 0 ? "danger" : row.stock <= row.lowStockAt ? "warning" : "neutral"}>
                        {row.stock}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Link href={`/admin/products/${row.id}`} className={ghostBtnClass}>
                          Edit
                        </Link>
                        <form action={archiveProduct}>
                          <input type="hidden" name="id" value={row.id} />
                          <input type="hidden" name="archived" value={row.archived ? "0" : "1"} />
                          <button
                            type="submit"
                            className={row.archived ? ghostBtnClass : dangerBtnClass}
                          >
                            {row.archived ? "Restore" : "Archive"}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-ink-3">
                    No products match this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
