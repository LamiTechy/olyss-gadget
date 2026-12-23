import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { and, asc, eq, sql, type SQL } from "drizzle-orm";
import { AlertTriangle } from "lucide-react";
import { getDb } from "@/db";
import { productVariants, products } from "@/db/schema";
import { updateVariantStock } from "@/app/admin/actions";
import {
  AdminNotice,
  Panel,
  pickParam,
  smallInputClass,
  submitClass,
} from "@/components/admin/ui";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatVariantLabel } from "@/lib/orders";
import { naira } from "@/lib/utils";

export const metadata: Metadata = { title: "Inventory" };

type Search = Record<string, string | string[] | undefined>;

export default function AdminInventoryPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <Inventory searchParams={searchParams} />
    </Suspense>
  );
}

async function Inventory({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const low = pickParam(sp, "low") === "1";

  const db = await getDb();
  const conds: SQL[] = [
    eq(productVariants.archived, false),
    eq(products.archived, false),
  ];
  if (low) {
    conds.push(sql`(${productVariants.stock} <= ${products.lowStockAt} or ${productVariants.stock} <= 0)`);
  }

  const rows = await db
    .select({
      variantId: productVariants.id,
      productId: productVariants.productId,
      storage: productVariants.storage,
      ram: productVariants.ram,
      colour: productVariants.colour,
      price: productVariants.price,
      stock: productVariants.stock,
      sku: productVariants.sku,
      productName: products.name,
      lowStockAt: products.lowStockAt,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(and(...conds))
    .orderBy(asc(products.name), asc(productVariants.position), asc(productVariants.id))
    .limit(250);

  const lowCount = rows.filter((row) => row.stock <= row.lowStockAt).length;
  const outCount = rows.filter((row) => row.stock <= 0).length;

  return (
    <div className="space-y-4">
      <AdminNotice ok={pickParam(sp, "ok") || undefined} error={pickParam(sp, "error") || undefined} />

      <Panel
        title="Inventory"
        description="Edit stock per variant. Product-level stock updates automatically, and back-in-stock alerts fire when a sold-out product returns."
        actions={
          <div className="flex gap-1.5">
            <Link
              href="/admin/inventory"
              className={
                !low
                  ? "rounded-lg bg-inverse px-3 py-1.5 text-xs font-bold text-ink-inverse"
                  : "rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-2 hover:text-ink"
              }
            >
              All variants
            </Link>
            <Link
              href="/admin/inventory?low=1"
              className={
                low
                  ? "rounded-lg bg-inverse px-3 py-1.5 text-xs font-bold text-ink-inverse"
                  : "rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-2 hover:text-ink"
              }
            >
              Low &amp; out of stock
            </Link>
          </div>
        }
      >
        {lowCount > 0 && (
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-lg bg-warning-soft px-2.5 py-1.5 text-xs font-semibold text-warning">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
            {outCount} out of stock · {lowCount} at or below threshold
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[0.68rem] font-bold uppercase tracking-wider text-ink-3">
                <th className="pb-2">Product</th>
                <th className="pb-2">Variant</th>
                <th className="pb-2 text-right">Price</th>
                <th className="pb-2">Stock</th>
                <th className="pb-2 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.variantId}>
                  <td className="py-2.5 pr-3">
                    <Link href={`/admin/products/${row.productId}`} className="font-semibold text-ink hover:text-accent">
                      {row.productName}
                    </Link>
                    <span className="block font-mono text-[0.68rem] text-ink-3">{row.sku}</span>
                  </td>
                  <td className="py-2.5 pr-3 text-ink-2">
                    {formatVariantLabel({
                      storage: row.storage,
                      ram: row.ram,
                      colour: row.colour,
                    })}
                  </td>
                  <td className="tnum py-2.5 pr-3 text-right text-ink">{naira(row.price)}</td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={row.stock <= 0 ? "danger" : row.stock <= row.lowStockAt ? "warning" : "success"}>
                      {row.stock <= 0 ? "Out of stock" : `${row.stock} in stock`}
                    </Badge>
                  </td>
                  <td className="py-2.5">
                    <form action={updateVariantStock} className="flex items-center justify-end gap-2">
                      <input type="hidden" name="variantId" value={row.variantId} />
                      <input type="hidden" name="productId" value={row.productId} />
                      {low && <input type="hidden" name="from" value="low" />}
                      <input
                        name="stock"
                        type="number"
                        min={0}
                        defaultValue={row.stock}
                        aria-label={`Stock for ${row.productName} ${formatVariantLabel({ storage: row.storage, ram: row.ram, colour: row.colour })}`}
                        className={`${smallInputClass} w-24 text-right`}
                      />
                      <button type="submit" className={submitClass}>
                        Save
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-ink-3">
                    {low ? "No low-stock variants. Everything is healthy." : "No variants found."}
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
