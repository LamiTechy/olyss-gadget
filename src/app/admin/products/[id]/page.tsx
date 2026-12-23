import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { categories, productVariants, products } from "@/db/schema";
import { ProductForm, type ProductFormInitial } from "@/components/admin/product-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <EditProduct params={params} />
    </Suspense>
  );
}

async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await io();
  const { id } = await params;
  const productId = decodeURIComponent(id);
  const db = await getDb();

  const [[product], cats, variants] = await Promise.all([
    db.select().from(products).where(eq(products.id, productId)).limit(1),
    db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .orderBy(asc(categories.position), asc(categories.name)),
    db
      .select()
      .from(productVariants)
      .where(and(eq(productVariants.productId, productId), eq(productVariants.archived, false)))
      .orderBy(asc(productVariants.position), asc(productVariants.id)),
  ]);

  if (!product) notFound();

  const images = Array.isArray(product.images)
    ? (product.images as { url?: string; alt?: string }[]).map((image) => ({
        url: image.url ?? "",
        alt: image.alt ?? "",
      }))
    : [];
  const tags = Array.isArray(product.tags) ? (product.tags as string[]) : [];
  const keySpecs = Array.isArray(product.keySpecs) ? (product.keySpecs as string[]) : [];
  const specs = Array.isArray(product.specs)
    ? (product.specs as { group: string; items: { label: string; value: string }[] }[])
    : [];
  const inspection = Array.isArray(product.inspection)
    ? (product.inspection as { label: string; status: "pass" | "note" }[])
    : [];

  const initial: ProductFormInitial = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    categoryId: product.categoryId,
    condition: product.condition,
    summary: product.summary ?? "",
    description: product.description ?? "",
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    costPrice: product.costPrice,
    stock: product.stock,
    lowStockAt: product.lowStockAt,
    warrantyMonths: product.warrantyMonths,
    featured: product.featured,
    justDropped: product.justDropped,
    archived: product.archived,
    tags,
    keySpecs,
    images,
    specs,
    variants: variants.map((v) => ({
      storage: v.storage,
      ram: v.ram,
      colour: v.colour,
      price: v.price,
      compareAtPrice: v.compareAtPrice,
      stock: v.stock,
    })),
    batteryHealth: product.batteryHealth,
    networkLock: product.networkLock ?? "",
    accountLock: product.accountLock ?? "",
    inspection,
  };

  return (
    <div>
      <h1 className="mb-4 font-display text-xl font-extrabold text-ink">
        Edit product
      </h1>
      <ProductForm categories={cats} initial={initial} />
    </div>
  );
}
