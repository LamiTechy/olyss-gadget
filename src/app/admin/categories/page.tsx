import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { asc, count, eq, sql } from "drizzle-orm";
import { Plus } from "lucide-react";
import { getDb } from "@/db";
import { categories, products } from "@/db/schema";
import { archiveCategory, saveCategory } from "@/app/admin/actions";
import {
  AdminNotice,
  Panel,
  dangerBtnClass,
  ghostBtnClass,
  pickParam,
  smallInputClass,
  smallLabelClass,
  submitClass,
} from "@/components/admin/ui";
import { CategoryIcon } from "@/components/icons";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Categories" };

type Search = Record<string, string | string[] | undefined>;

const ICON_OPTIONS = [
  "Smartphone",
  "Tablet",
  "Watch",
  "Headphones",
  "Laptop",
  "Monitor",
  "Camera",
  "Gamepad2",
  "Package",
];

export default function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <Categories searchParams={searchParams} />
    </Suspense>
  );
}

function CategoryFields({
  category,
}: {
  category?: {
    name: string;
    slug: string;
    tagline: string | null;
    description: string | null;
    icon: string;
    position: number;
  };
}) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="lg:col-span-2">
          <span className={smallLabelClass}>Name *</span>
          <input name="name" required defaultValue={category?.name ?? ""} className={`${smallInputClass} mt-1`} placeholder="e.g. Phones" />
        </label>
        <label>
          <span className={smallLabelClass}>Slug</span>
          <input name="slug" defaultValue={category?.slug ?? ""} className={`${smallInputClass} mt-1 font-mono`} placeholder="auto from name" />
        </label>
        <label>
          <span className={smallLabelClass}>Icon</span>
          <select name="icon" defaultValue={category?.icon ?? "Package"} className={`${smallInputClass} mt-1`}>
            {ICON_OPTIONS.map((icon) => (
              <option key={icon} value={icon}>{icon}</option>
            ))}
          </select>
        </label>
        <label>
          <span className={smallLabelClass}>Position</span>
          <input name="position" type="number" defaultValue={category?.position ?? 0} className={`${smallInputClass} tnum mt-1`} />
        </label>
        <label className="sm:col-span-2 lg:col-span-3">
          <span className={smallLabelClass}>Tagline</span>
          <input name="tagline" defaultValue={category?.tagline ?? ""} className={`${smallInputClass} mt-1`} placeholder="Short line shown on the category tile" />
        </label>
        <label className="sm:col-span-2 lg:col-span-5">
          <span className={smallLabelClass}>Description</span>
          <input name="description" defaultValue={category?.description ?? ""} className={`${smallInputClass} mt-1`} />
        </label>
      </div>
    </>
  );
}

async function Categories({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const db = await getDb();

  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      tagline: categories.tagline,
      description: categories.description,
      icon: categories.icon,
      position: categories.position,
      archived: categories.archived,
      productCount: count(products.id),
    })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.position), asc(categories.name));

  void sql;

  return (
    <div className="space-y-4">
      <AdminNotice ok={pickParam(sp, "ok") || undefined} error={pickParam(sp, "error") || undefined} />

      <Panel
        title="Categories"
        description="Categories power the shop filters, homepage tiles and navigation. Archive a category to hide it without deleting products."
      >
        <div className="space-y-3">
          {rows.map((category) => (
            <details
              key={category.id}
              className="rounded-xl border border-line bg-surface p-3"
            >
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold text-ink">
                  <CategoryIcon name={category.icon} className="h-4 w-4 text-accent" aria-hidden />
                  {category.name}
                  <span className="text-xs font-normal text-ink-3">/{category.slug}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Badge tone="neutral">{category.productCount} products</Badge>
                  {category.archived && <Badge tone="danger">Archived</Badge>}
                </span>
              </summary>
              <div className="mt-3 border-t border-line pt-3">
                <form action={saveCategory} className="space-y-3">
                  <input type="hidden" name="id" value={category.id} />
                  <CategoryFields category={category} />
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="submit" className={submitClass}>Save category</button>
                  </div>
                </form>
                <form action={archiveCategory} className="mt-2">
                  <input type="hidden" name="id" value={category.id} />
                  <input type="hidden" name="archived" value={category.archived ? "0" : "1"} />
                  <button type="submit" className={category.archived ? ghostBtnClass : dangerBtnClass}>
                    {category.archived ? "Restore category" : "Archive category"}
                  </button>
                </form>
              </div>
            </details>
          ))}
        </div>
      </Panel>

      <Panel title="Add category">
        <form action={saveCategory} className="space-y-3">
          <CategoryFields />
          <button type="submit" className={submitClass}>
            <Plus className="h-4 w-4" aria-hidden />
            Add category
          </button>
        </form>
      </Panel>
    </div>
  );
}
