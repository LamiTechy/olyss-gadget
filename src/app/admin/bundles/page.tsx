import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { asc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { getDb } from "@/db";
import { bundles, products } from "@/db/schema";
import { deleteBundle, saveBundle } from "@/app/admin/actions";
import {
  AdminNotice,
  Panel,
  dangerBtnClass,
  pickParam,
  smallInputClass,
  smallLabelClass,
  submitClass,
} from "@/components/admin/ui";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { naira } from "@/lib/utils";

export const metadata: Metadata = { title: "Bundles" };

type Search = Record<string, string | string[] | undefined>;

export default function AdminBundlesPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <BundlesAdmin searchParams={searchParams} />
    </Suspense>
  );
}

type BundleRow = {
  id: string;
  name: string;
  description: string | null;
  productIds: string[] | null;
  price: number;
  compareAtPrice: number | null;
  active: boolean;
  position: number;
};

function BundleFields({ bundle }: { bundle?: BundleRow }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label>
        <span className={smallLabelClass}>Name *</span>
        <input name="name" required defaultValue={bundle?.name ?? ""} className={`${smallInputClass} mt-1`} placeholder="iPhone + AirPods bundle" />
      </label>
      <label>
        <span className={smallLabelClass}>Description</span>
        <input name="description" defaultValue={bundle?.description ?? ""} className={`${smallInputClass} mt-1`} />
      </label>
      <label>
        <span className={smallLabelClass}>Bundle price (₦) *</span>
        <input name="price" type="number" min={0} required defaultValue={bundle?.price ?? ""} className={`${smallInputClass} tnum mt-1`} />
      </label>
      <label>
        <span className={smallLabelClass}>Compare-at price (₦)</span>
        <input name="compareAtPrice" type="number" min={0} defaultValue={bundle?.compareAtPrice ?? ""} className={`${smallInputClass} tnum mt-1`} placeholder="Sum of separate prices" />
      </label>
      <label>
        <span className={smallLabelClass}>Position</span>
        <input name="position" type="number" defaultValue={bundle?.position ?? 0} className={`${smallInputClass} tnum mt-1`} />
      </label>
      <label className="flex items-end gap-2 pb-2">
        <input type="checkbox" name="active" defaultChecked={bundle?.active ?? true} className="h-4 w-4 accent-[var(--accent)]" />
        <span className="text-sm font-semibold text-ink">Active</span>
      </label>
      <label className="sm:col-span-2">
        <span className={smallLabelClass}>Product IDs / slugs (one per line, 2–5 items)</span>
        <textarea
          name="productIds"
          rows={3}
          defaultValue={(bundle?.productIds ?? []).join("\n")}
          className={`${smallInputClass} mt-1 h-auto py-2 font-mono text-xs`}
          placeholder={"apple-iphone-15-pro-max\napple-airpods-pro-2"}
        />
      </label>
    </div>
  );
}

async function BundlesAdmin({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const db = await getDb();
  const [rows, productRows] = await Promise.all([
    db.select().from(bundles).orderBy(asc(bundles.position), asc(bundles.name)),
    db.select({ id: products.id, name: products.name, price: products.price }).from(products).orderBy(asc(products.name)),
  ]);

  const names = new Map(productRows.map((p) => [p.id, p.name]));
  const prices = new Map(productRows.map((p) => [p.id, p.price]));

  return (
    <div className="space-y-4">
      <AdminNotice ok={pickParam(sp, "ok") || undefined} error={pickParam(sp, "error") || undefined} />

      <Panel
        title="Bundles"
        description="Curated sets sold together at one price. Shown on the Deals page and bundled into the cart as separate lines."
      >
        <div className="space-y-3">
          {rows.map((bundle) => {
            const ids = bundle.productIds ?? [];
            const sum = ids.reduce((total, id) => total + (prices.get(id) ?? 0), 0);
            return (
              <details key={bundle.id} className="rounded-xl border border-line bg-surface p-3">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="block font-semibold text-ink">{bundle.name}</span>
                    <span className="text-xs text-ink-3">
                      {naira(bundle.price)} for {ids.length} items{discount(sum, bundle) > 0 ? ` · saves ${naira(discount(sum, bundle))}` : ""}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    {bundle.active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Hidden</Badge>}
                    {ids.some((id) => !prices.has(id)) && <Badge tone="danger">Missing product</Badge>}
                  </span>
                </summary>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {ids.map((id) => (
                    <li key={id} className="rounded-md bg-chip px-2 py-0.5 text-xs text-ink-2">
                      {names.get(id) ?? `${id} (missing)`}
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-xs text-ink-3">
                  Separate total: {naira(sum)}
                  {bundle.compareAtPrice ? ` · compare-at ${naira(bundle.compareAtPrice)}` : ""}
                </p>
                <div className="mt-3 border-t border-line pt-3">
                  <form action={saveBundle} className="space-y-3">
                    <input type="hidden" name="id" value={bundle.id} />
                    <BundleFields bundle={{ ...bundle, productIds: ids }} />
                    <button type="submit" className={submitClass}>Save bundle</button>
                  </form>
                  <form action={deleteBundle} className="mt-2">
                    <input type="hidden" name="id" value={bundle.id} />
                    <button type="submit" className={dangerBtnClass}>Delete bundle</button>
                  </form>
                </div>
              </details>
            );
          })}
          {rows.length === 0 && <p className="text-sm text-ink-3">No bundles yet.</p>}
        </div>
      </Panel>

      <Panel title="Create bundle">
        <form action={saveBundle} className="space-y-3">
          <BundleFields />
          <button type="submit" className={submitClass}>
            <Plus className="h-4 w-4" aria-hidden />
            Create bundle
          </button>
        </form>
      </Panel>
    </div>
  );
}

function discount(separateTotal: number, bundle: BundleRow) {
  const compare = bundle.compareAtPrice ?? separateTotal;
  return Math.max(0, compare - bundle.price);
}
