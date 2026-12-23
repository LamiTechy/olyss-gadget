import { asc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { categories, products } from "@/db/schema";
import { getSessionUser } from "@/lib/auth-helpers";

function csvEscape(value: string | number | null | undefined) {
  const text = value == null ? "" : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

/** Admin-only product export. Columns match the CSV import format. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return new Response("Unauthorized", { status: 403 });
  }

  const db = await getDb();
  const rows = await db
    .select({
      slug: products.slug,
      name: products.name,
      brand: products.brand,
      category: categories.slug,
      condition: products.condition,
      price: products.price,
      compareAtPrice: products.compareAtPrice,
      stock: products.stock,
      warrantyMonths: products.warrantyMonths,
      summary: products.summary,
      description: products.description,
      tags: products.tags,
      keySpecs: products.keySpecs,
      images: products.images,
      archived: products.archived,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .orderBy(asc(products.name));

  const header = [
    "slug",
    "name",
    "brand",
    "category",
    "condition",
    "price",
    "compareAtPrice",
    "stock",
    "warrantyMonths",
    "summary",
    "description",
    "tags",
    "keySpecs",
    "image1",
    "image2",
    "image3",
    "archived",
  ];

  const lines = rows.map((row) => {
    const images = Array.isArray(row.images)
      ? (row.images as { url?: string }[]).map((i) => i.url ?? "")
      : [];
    const tags = Array.isArray(row.tags) ? (row.tags as string[]) : [];
    const keySpecs = Array.isArray(row.keySpecs) ? (row.keySpecs as string[]) : [];
    return [
      row.slug,
      row.name,
      row.brand,
      row.category,
      row.condition,
      row.price,
      row.compareAtPrice ?? "",
      row.stock,
      row.warrantyMonths,
      row.summary ?? "",
      row.description ?? "",
      tags.join("|"),
      keySpecs.join("|"),
      images[0] ?? "",
      images[1] ?? "",
      images[2] ?? "",
      row.archived ? "1" : "0",
    ]
      .map(csvEscape)
      .join(",");
  });

  void sql;
  const csv = [header.join(","), ...lines].join("\r\n");
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="olyss-products-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
