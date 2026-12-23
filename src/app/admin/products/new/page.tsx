import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { categories } from "@/db/schema";
import { ProductForm, type ProductFormInitial } from "@/components/admin/product-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Add product" };

export default function NewProductPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <NewProduct />
    </Suspense>
  );
}

async function NewProduct() {
  await io();
  const db = await getDb();
  const cats = await db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .where(eq(categories.archived, false))
    .orderBy(asc(categories.position), asc(categories.name));

  const initial: ProductFormInitial = {
    id: null,
    slug: "",
    name: "",
    brand: "",
    categoryId: cats[0]?.id ?? "",
    condition: "new",
    summary: "",
    description: "",
    price: 0,
    compareAtPrice: null,
    costPrice: null,
    stock: 0,
    lowStockAt: 3,
    warrantyMonths: 12,
    featured: false,
    justDropped: false,
    archived: false,
    tags: [],
    keySpecs: [],
    images: [],
    specs: [],
    variants: [],
    batteryHealth: null,
    networkLock: "",
    accountLock: "",
    inspection: [],
  };

  return (
    <div>
      <h1 className="mb-4 font-display text-xl font-extrabold text-ink">Add product</h1>
      <ProductForm categories={cats} initial={initial} />
    </div>
  );
}
