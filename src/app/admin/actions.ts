"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { and, count, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, type Database } from "@/db";
import {
  bundles,
  categories,
  deliveryZones,
  flashSales,
  instalmentRequests,
  orderItems,
  productVariants,
  products,
  promoCodes,
  questions,
  reviews,
  tradeIns,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth-helpers";
import { notifyBackInStock, notifyPriceDrop } from "@/lib/alerts";
import { updateOrderStatus, type OrderStatus } from "@/lib/orders";
import { notifyAllSubscribers } from "@/lib/push";
import { slugify } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function str(fd: FormData, key: string, max = 300) {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}

function num(fd: FormData, key: string, fallback = 0) {
  const raw = String(fd.get(key) ?? "").replace(/,/g, "").trim();
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function optionalNum(fd: FormData, key: string): number | null {
  const raw = String(fd.get(key) ?? "").replace(/,/g, "").trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

function bool(fd: FormData, key: string) {
  const v = fd.get(key);
  return v === "on" || v === "1" || v === "true";
}

function lines(fd: FormData, key: string) {
  return String(fd.get(key) ?? "")
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function go(path: string, params: { ok?: string; error?: string }): never {
  const sp = new URLSearchParams();
  if (params.ok) sp.set("ok", params.ok);
  if (params.error) sp.set("error", params.error);
  const qs = sp.toString();
  redirect(qs ? `${path}?${qs}` : path);
}

function fail(path: string, message: string): never {
  go(path, { error: message });
}

function messageOf(error: unknown, fallback: string) {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message ?? fallback;
  }
  if (error instanceof Error) return error.message.slice(0, 240);
  return fallback;
}

function refreshStore() {
  revalidatePath("/", "layout");
}

/* ------------------------------------------------------------------ */
/* Products                                                           */
/* ------------------------------------------------------------------ */

const variantSchema = z.object({
  id: z.string().max(40).nullable().optional(),
  storage: z.string().trim().max(20).nullable().optional(),
  ram: z.string().trim().max(20).nullable().optional(),
  colour: z.string().trim().max(40).nullable().optional(),
  price: z.number().int().min(0).max(100_000_000),
  compareAtPrice: z.number().int().min(0).max(100_000_000).nullable().optional(),
  stock: z.number().int().min(0).max(1_000_000),
});

const inspectionSchema = z.object({
  label: z.string().trim().min(1).max(160),
  status: z.enum(["pass", "note"]),
});

const productPayloadSchema = z.object({
  id: z.string().trim().max(40).nullable().optional(),
  slug: z.string().trim().min(2, "Enter a slug").max(80),
  name: z.string().trim().min(2, "Enter a product name").max(140),
  brand: z.string().trim().min(1, "Enter a brand").max(60),
  categoryId: z.string().trim().min(1, "Choose a category").max(40),
  condition: z.enum(["new", "uk_used", "refurbished", "open_box"]),
  summary: z.string().trim().max(500).default(""),
  description: z.string().trim().max(5000).default(""),
  price: z.number().int().min(0, "Price cannot be negative").max(100_000_000),
  compareAtPrice: z.number().int().min(0).max(100_000_000).nullable().optional(),
  costPrice: z.number().int().min(0).max(100_000_000).nullable().optional(),
  stock: z.number().int().min(0).max(1_000_000),
  lowStockAt: z.number().int().min(0).max(1000).default(3),
  warrantyMonths: z.number().int().min(0).max(60).default(0),
  featured: z.boolean().default(false),
  justDropped: z.boolean().default(false),
  archived: z.boolean().default(false),
  tags: z.array(z.string().trim().min(1).max(30)).max(20).default([]),
  keySpecs: z.array(z.string().trim().min(1).max(200)).max(15).default([]),
  images: z
    .array(
      z.object({
        url: z.string().trim().min(1).max(600),
        alt: z.string().trim().max(160).optional().default(""),
      })
    )
    .max(12)
    .default([]),
  specs: z
    .array(
      z.object({
        group: z.string().trim().min(1).max(60),
        items: z
          .array(
            z.object({
              label: z.string().trim().min(1).max(80),
              value: z.string().trim().min(1).max(240),
            })
          )
          .max(40),
      })
    )
    .max(14)
    .default([]),
  variants: z.array(variantSchema).max(80).default([]),
  batteryHealth: z.number().int().min(0).max(100).nullable().optional(),
  networkLock: z.string().trim().max(120).default(""),
  accountLock: z.string().trim().max(120).default(""),
  inspection: z.array(inspectionSchema).max(16).default([]),
});

export type ProductPayload = z.infer<typeof productPayloadSchema>;

export async function saveProduct(formData: FormData) {
  await requireAdmin();

  let payload: ProductPayload;
  try {
    payload = productPayloadSchema.parse(
      JSON.parse(String(formData.get("payload") ?? "{}"))
    );
  } catch (error) {
    fail(
      "/admin/products",
      `Could not save product: ${
        error instanceof z.ZodError
          ? error.issues[0]?.path?.join(".") + " — " + error.issues[0]?.message
          : "invalid data"
      }`
    );
  }

  const db = await getDb();
  const category = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, payload.categoryId))
    .limit(1);
  if (category.length === 0) fail("/admin/products", "Choose a valid category");

  let slug = payload.slug;
  const existingId = payload.id || null;
  const [clash] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.slug, slug))
    .limit(1);
  if (clash && clash.id !== existingId) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }
  const id = existingId ?? slug;

  const [existing] = existingId
    ? await db.select().from(products).where(eq(products.id, existingId)).limit(1)
    : [];

  const images = payload.images
    .filter((image) => image.url)
    .map((image) => ({
      url: image.url,
      alt: image.alt || payload.name,
      type: "image" as const,
    }));

  const variants = payload.variants.filter(
    (v) => v.storage || v.ram || v.colour || payload.variants.length === 1
  );
  const totalStock = variants.length
    ? variants.reduce((sum, v) => sum + v.stock, 0)
    : payload.stock;

  const searchText = [
    payload.name,
    payload.brand,
    payload.categoryId,
    payload.condition.replace(/_/g, " "),
    payload.summary,
    payload.tags.join(" "),
    payload.keySpecs.join(" "),
  ]
    .join(" ")
    .toLowerCase();

  const values = {
    id,
    slug,
    name: payload.name,
    brand: payload.brand,
    categoryId: payload.categoryId,
    condition: payload.condition,
    summary: payload.summary || null,
    description: payload.description || null,
    specs: payload.specs,
    keySpecs: payload.keySpecs,
    images,
    price: payload.price,
    compareAtPrice:
      payload.compareAtPrice && payload.compareAtPrice > payload.price
        ? payload.compareAtPrice
        : null,
    costPrice: payload.costPrice ?? null,
    stock: totalStock,
    lowStockAt: payload.lowStockAt,
    warrantyMonths: payload.warrantyMonths,
    tags: payload.tags.map((t) => t.toLowerCase()),
    batteryHealth: payload.batteryHealth ?? null,
    inspection: payload.inspection.length ? payload.inspection : null,
    networkLock: payload.networkLock || null,
    accountLock: payload.accountLock || null,
    featured: payload.featured,
    justDropped: payload.justDropped,
    archived: payload.archived,
    searchText,
    updatedAt: new Date(),
  };

  await db.transaction(async (txRaw) => {
    const tx = txRaw as unknown as Database;
    if (existing) {
      await tx.update(products).set(values).where(eq(products.id, id));
    } else {
      await tx.insert(products).values({
        ...values,
        rating: 0,
        reviewCount: 0,
        soldCount: 0,
        viewCount: 0,
        createdAt: new Date(),
      });
    }

    // Replace variants wholesale — the form is the source of truth.
    await tx.delete(productVariants).where(eq(productVariants.productId, id));
    if (variants.length > 0) {
      await tx.insert(productVariants).values(
        variants.map((v, index) => ({
          id: `${id.slice(0, 24)}-v${index + 1}-${randomBytes(2).toString("hex")}`.slice(0, 40),
          productId: id,
          storage: v.storage || null,
          ram: v.ram || null,
          colour: v.colour || null,
          price: v.price,
          compareAtPrice:
            v.compareAtPrice && v.compareAtPrice > v.price ? v.compareAtPrice : null,
          stock: v.stock,
          sku: `${id}:${v.storage ?? "-"}:${v.ram ?? "-"}:${v.colour ?? "-"}:${index + 1}`.toUpperCase().slice(0, 80),
          position: index,
          archived: false,
        }))
      );
    }
  });

  // Customer alerts on meaningful changes.
  if (existing) {
    if (payload.price < existing.price) {
      await notifyPriceDrop(id, existing.price, payload.price).catch(() => 0);
    }
    if (existing.stock <= 0 && totalStock > 0) {
      await notifyBackInStock(id).catch(() => 0);
    }
  }

  refreshStore();
  go("/admin/products", {
    ok: existing ? `Updated ${payload.name}` : `Created ${payload.name}`,
  });
}

export async function archiveProduct(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  const archived = str(formData, "archived", 5) === "1";
  if (!id) fail("/admin/products", "Missing product");

  const db = await getDb();
  await db
    .update(products)
    .set({ archived, updatedAt: new Date() })
    .where(eq(products.id, id));
  refreshStore();
  go("/admin/products", {
    ok: archived ? "Product archived" : "Product restored to the shop",
  });
}

/* ----------------------------- CSV --------------------------------- */

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export async function importProductsCsv(formData: FormData) {
  await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    fail("/admin/products", "Choose a CSV file to import");
  }
  const text = await file.text();
  const rows = parseCsv(text);
  if (rows.length < 2) {
    fail("/admin/products", "CSV needs a header row and at least one product row");
  }

  const header = rows[0]!.map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name);
  const required = ["slug", "name", "brand", "category", "condition", "price", "stock"];
  const missing = required.filter((key) => col(key) === -1);
  if (missing.length > 0) {
    fail("/admin/products", `CSV is missing columns: ${missing.join(", ")}`);
  }

  const db = await getDb();
  const cats = await db
    .select({ id: categories.id, name: categories.name, slug: categories.slug })
    .from(categories);
  const catByKey = new Map<string, string>();
  for (const c of cats) {
    catByKey.set(c.id.toLowerCase(), c.id);
    catByKey.set(c.slug.toLowerCase(), c.id);
    catByKey.set(c.name.toLowerCase(), c.id);
  }

  let imported = 0;
  let skipped = 0;
  const allowedConditions = new Set(["new", "uk_used", "refurbished", "open_box"]);

  for (const row of rows.slice(1)) {
    const get = (name: string) => {
      const idx = col(name);
      return idx === -1 ? "" : (row[idx] ?? "").trim();
    };
    const name = get("name");
    const brand = get("brand");
    const slug = slugify(get("slug") || name);
    const categoryId = catByKey.get(get("category").toLowerCase());
    const condition = get("condition").toLowerCase();
    const price = Number(get("price"));

    if (
      !name ||
      !brand ||
      !slug ||
      !categoryId ||
      !allowedConditions.has(condition) ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      skipped += 1;
      continue;
    }

    const priceInt = Math.round(price);
    const compareRaw = get("compareatprice") || get("compare_at_price");
    const compareAt = compareRaw ? Math.round(Number(compareRaw)) : null;
    const stock = Math.max(0, Math.round(Number(get("stock") || "0")));
    const warranty = Math.max(0, Math.round(Number(get("warrantymonths") || get("warranty_months") || "0")));
    const tags = (get("tags") || "").split(/[;|]/).map((t) => t.trim().toLowerCase()).filter(Boolean);
    const keySpecs = (get("keyspecs") || "").split(/[;|]/).map((t) => t.trim()).filter(Boolean);
    const images = ["image1", "image2", "image3", "image"]
      .map((key) => get(key))
      .filter(Boolean)
      .map((url) => ({ url, alt: name, type: "image" as const }));

    const [existing] = await db.select().from(products).where(eq(products.id, slug)).limit(1);
    const values = {
      id: slug,
      slug,
      name,
      brand,
      categoryId,
      condition: condition as "new" | "uk_used" | "refurbished" | "open_box",
      summary: get("summary") || null,
      description: get("description") || null,
      images,
      price: priceInt,
      compareAtPrice: compareAt && compareAt > priceInt ? compareAt : null,
      stock,
      warrantyMonths: warranty,
      tags,
      keySpecs,
      searchText: [name, brand, categoryId, condition.replace("_", " "), get("summary"), tags.join(" "), keySpecs.join(" ")].join(" ").toLowerCase(),
      updatedAt: new Date(),
    };

    if (existing) {
      await db.update(products).set(values).where(eq(products.id, slug));
    } else {
      await db.insert(products).values({
        ...values,
        batteryHealth: null,
        inspection: null,
        networkLock: null,
        accountLock: null,
        featured: false,
        justDropped: false,
        archived: false,
        createdAt: new Date(),
      });
    }

    const existingVariants = await db
      .select({ id: productVariants.id })
      .from(productVariants)
      .where(eq(productVariants.productId, slug));
    if (existingVariants.length === 0) {
      await db.insert(productVariants).values({
        id: `${slug.slice(0, 30)}-v1`.slice(0, 40),
        productId: slug,
        colour: "Standard",
        price: priceInt,
        stock,
        sku: `${slug}:BASE`.toUpperCase().slice(0, 80),
        position: 0,
      });
    }

    imported += 1;
  }

  refreshStore();
  go("/admin/products", {
    ok: `CSV import finished — ${imported} saved${skipped ? `, ${skipped} skipped` : ""}`,
  });
}

/* ------------------------------------------------------------------ */
/* Orders & inventory                                                 */
/* ------------------------------------------------------------------ */

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "packed",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "refunded",
] as const;

export async function setOrderStatus(formData: FormData) {
  await requireAdmin();
  const orderId = str(formData, "orderId", 40);
  const status = str(formData, "status", 30) as OrderStatus;
  const note = str(formData, "note", 200);
  if (!orderId || !ORDER_STATUSES.includes(status)) {
    fail("/admin/orders", "Invalid order update");
  }

  try {
    await updateOrderStatus(orderId, status, note || undefined);
  } catch (error) {
    fail("/admin/orders", messageOf(error, "Could not update the order"));
  }

  refreshStore();
  go(`/admin/orders/${orderId}`, { ok: `Order marked ${status.replace(/_/g, " ")}` });
}

export async function saveOrderItemImei(formData: FormData) {
  await requireAdmin();
  const itemId = str(formData, "itemId", 40);
  const orderId = str(formData, "orderId", 40);
  const imei = str(formData, "imei", 40);
  if (!itemId || !orderId) fail("/admin/orders", "Missing item");
  const db = await getDb();
  await db
    .update(orderItems)
    .set({ imei: imei || null })
    .where(eq(orderItems.id, itemId));
  go(`/admin/orders/${orderId}`, { ok: "IMEI saved" });
}

export async function updateVariantStock(formData: FormData) {
  await requireAdmin();
  const variantId = str(formData, "variantId", 40);
  const productId = str(formData, "productId", 40);
  const lowMode = str(formData, "from", 20) === "low";
  if (!variantId || !productId) fail("/admin/inventory", "Missing variant");

  const stock = Math.max(0, num(formData, "stock", 0));
  const db = await getDb();
  const [variantBefore] = await db
    .select({ stock: productVariants.stock })
    .from(productVariants)
    .where(eq(productVariants.id, variantId))
    .limit(1);
  const [productBefore] = await db
    .select({ stock: products.stock })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  await db
    .update(productVariants)
    .set({ stock })
    .where(eq(productVariants.id, variantId));

  const sums = await db
    .select({ total: sql<number>`coalesce(sum(${productVariants.stock}), 0)` })
    .from(productVariants)
    .where(and(eq(productVariants.productId, productId), eq(productVariants.archived, false)));
  const total = Number(sums[0]?.total ?? 0);
  await db
    .update(products)
    .set({ stock: total, updatedAt: new Date() })
    .where(eq(products.id, productId));

  if (productBefore && productBefore.stock <= 0 && total > 0) {
    await notifyBackInStock(productId).catch(() => 0);
  }
  void variantBefore;

  refreshStore();
  go(lowMode ? "/admin/inventory?low=1" : "/admin/inventory", {
    ok: "Stock updated",
  });
}

/* ------------------------------------------------------------------ */
/* Categories                                                         */
/* ------------------------------------------------------------------ */

export async function saveCategory(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  const name = str(formData, "name", 60);
  if (name.length < 2) fail("/admin/categories", "Enter a category name");
  const slug = slugify(str(formData, "slug", 60) || name);
  const icon = str(formData, "icon", 40) || "Package";
  const tagline = str(formData, "tagline", 120);
  const description = str(formData, "description", 400);
  const position = num(formData, "position", 0);

  const db = await getDb();
  if (id) {
    const clash = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, slug))
      .limit(1);
    if (clash[0] && clash[0].id !== id) {
      fail("/admin/categories", "That slug is already used by another category");
    }
    await db
      .update(categories)
      .set({ name, slug, tagline: tagline || null, description: description || null, icon, position })
      .where(eq(categories.id, id));
  } else {
    const clash = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, slug))
      .limit(1);
    if (clash[0]) fail("/admin/categories", "A category with that slug already exists");
    await db.insert(categories).values({
      id: `cat-${slug}`.slice(0, 40),
      name,
      slug,
      tagline: tagline || null,
      description: description || null,
      icon,
      position,
    });
  }
  refreshStore();
  go("/admin/categories", { ok: id ? "Category updated" : "Category added" });
}

export async function archiveCategory(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  const archived = str(formData, "archived", 5) === "1";
  if (!id) fail("/admin/categories", "Missing category");
  const db = await getDb();
  await db.update(categories).set({ archived }).where(eq(categories.id, id));
  refreshStore();
  go("/admin/categories", {
    ok: archived ? "Category archived" : "Category restored",
  });
}

/* ------------------------------------------------------------------ */
/* Promo codes                                                        */
/* ------------------------------------------------------------------ */

export async function savePromo(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  const code = str(formData, "code", 30).toUpperCase().replace(/\s+/g, "");
  if (code.length < 3) fail("/admin/promos", "Promo code must be at least 3 characters");
  const percentOff = optionalNum(formData, "percentOff");
  const amountOff = optionalNum(formData, "amountOff");
  if (!percentOff && !amountOff) {
    fail("/admin/promos", "Give either a percent off or an amount off");
  }
  const minSpend = Math.max(0, num(formData, "minSpend", 0));
  const maxDiscount = optionalNum(formData, "maxDiscount");
  const usageLimit = optionalNum(formData, "usageLimit");
  const expiresRaw = str(formData, "expiresAt", 40);
  const expiresAt = expiresRaw ? new Date(expiresRaw) : null;
  const active = bool(formData, "active");

  const db = await getDb();
  if (id) {
    await db
      .update(promoCodes)
      .set({
        code,
        percentOff: percentOff || null,
        amountOff: percentOff ? null : amountOff,
        minSpend,
        maxDiscount: percentOff ? maxDiscount : null,
        usageLimit,
        expiresAt: expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null,
        active,
      })
      .where(eq(promoCodes.id, id));
  } else {
    const [clash] = await db
      .select({ id: promoCodes.id })
      .from(promoCodes)
      .where(eq(promoCodes.code, code))
      .limit(1);
    if (clash) fail("/admin/promos", "That promo code already exists");
    await db.insert(promoCodes).values({
      id: `promo-${randomBytes(4).toString("hex")}`,
      code,
      percentOff: percentOff || null,
      amountOff: percentOff ? null : amountOff,
      minSpend,
      maxDiscount: percentOff ? maxDiscount : null,
      usageLimit,
      expiresAt: expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null,
      active,
    });
  }
  refreshStore();
  go("/admin/promos", { ok: id ? "Promo updated" : "Promo created" });
}

export async function deletePromo(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  if (!id) fail("/admin/promos", "Missing promo");
  const db = await getDb();
  await db.delete(promoCodes).where(eq(promoCodes.id, id));
  refreshStore();
  go("/admin/promos", { ok: "Promo deleted" });
}

/* ------------------------------------------------------------------ */
/* Flash sales & bundles                                              */
/* ------------------------------------------------------------------ */

export async function saveFlashSale(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  const title = str(formData, "title", 100);
  if (title.length < 2) fail("/admin/flash-sales", "Enter a title");
  const subtitle = str(formData, "subtitle", 200);
  const percentOff = Math.min(80, Math.max(0, num(formData, "percentOff", 0)));
  const productIds = lines(formData, "productIds").slice(0, 40);
  const startsRaw = str(formData, "startsAt", 40);
  const endsRaw = str(formData, "endsAt", 40);
  const startsAt = startsRaw ? new Date(startsRaw) : new Date();
  const endsAt = endsRaw ? new Date(endsRaw) : new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    fail("/admin/flash-sales", "Enter valid start and end times");
  }
  if (endsAt <= startsAt) fail("/admin/flash-sales", "End time must be after the start time");
  const active = bool(formData, "active");
  const position = num(formData, "position", 0);

  const db = await getDb();
  if (id) {
    await db
      .update(flashSales)
      .set({ title, subtitle: subtitle || null, percentOff, productIds, startsAt, endsAt, active, position })
      .where(eq(flashSales.id, id));
  } else {
    await db.insert(flashSales).values({
      id: `flash-${randomBytes(4).toString("hex")}`,
      title,
      subtitle: subtitle || null,
      percentOff,
      productIds,
      startsAt,
      endsAt,
      active,
      position,
    });
  }
  refreshStore();
  go("/admin/flash-sales", { ok: id ? "Flash sale updated" : "Flash sale created" });
}

export async function deleteFlashSale(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  if (!id) fail("/admin/flash-sales", "Missing flash sale");
  const db = await getDb();
  await db.delete(flashSales).where(eq(flashSales.id, id));
  refreshStore();
  go("/admin/flash-sales", { ok: "Flash sale deleted" });
}

export async function sendFlashPush(formData: FormData) {
  await requireAdmin();
  const title = str(formData, "title", 80) || "Flash sale at Olyss";
  const body = str(formData, "body", 180);
  if (body.length < 5) fail("/admin/flash-sales", "Write a short push message");
  const sent = await notifyAllSubscribers({
    title,
    body,
    url: "/deals",
    tag: "flash-sale",
  });
  go("/admin/flash-sales", {
    ok: sent > 0 ? `Push sent to ${sent} device${sent === 1 ? "" : "s"}` : "No push subscribers yet (or push is not configured)",
  });
}

export async function saveBundle(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  const name = str(formData, "name", 120);
  if (name.length < 2) fail("/admin/bundles", "Enter a bundle name");
  const description = str(formData, "description", 300);
  const productIds = lines(formData, "productIds").slice(0, 12);
  const price = num(formData, "price", 0);
  const compareAtPrice = optionalNum(formData, "compareAtPrice");
  const active = bool(formData, "active");
  const position = num(formData, "position", 0);

  const db = await getDb();
  if (id) {
    await db
      .update(bundles)
      .set({ name, description: description || null, productIds, price, compareAtPrice, active, position })
      .where(eq(bundles.id, id));
  } else {
    await db.insert(bundles).values({
      id: `bundle-${randomBytes(4).toString("hex")}`,
      name,
      description: description || null,
      productIds,
      price,
      compareAtPrice,
      active,
      position,
    });
  }
  refreshStore();
  go("/admin/bundles", { ok: id ? "Bundle updated" : "Bundle created" });
}

export async function deleteBundle(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  if (!id) fail("/admin/bundles", "Missing bundle");
  const db = await getDb();
  await db.delete(bundles).where(eq(bundles.id, id));
  refreshStore();
  go("/admin/bundles", { ok: "Bundle deleted" });
}

/* ------------------------------------------------------------------ */
/* Delivery zones                                                     */
/* ------------------------------------------------------------------ */

export async function saveDeliveryZone(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  const name = str(formData, "name", 100);
  if (name.length < 2) fail("/admin/delivery", "Enter a zone name");
  const fee = Math.max(0, num(formData, "fee", 0));
  const eta = str(formData, "eta", 60) || "2 – 4 days";
  const cutoff = str(formData, "cutoff", 40);
  const cod = bool(formData, "cod");
  const active = bool(formData, "active");
  const position = num(formData, "position", 0);

  const db = await getDb();
  if (id) {
    await db
      .update(deliveryZones)
      .set({ name, fee, eta, cutoff: cutoff || null, cod, active, position })
      .where(eq(deliveryZones.id, id));
  } else {
    await db.insert(deliveryZones).values({
      id: `zone-${slugify(name)}-${randomBytes(2).toString("hex")}`.slice(0, 40),
      name,
      fee,
      eta,
      cutoff: cutoff || null,
      cod,
      active,
      position,
    });
  }
  refreshStore();
  go("/admin/delivery", { ok: id ? "Zone updated" : "Zone added" });
}

/* ------------------------------------------------------------------ */
/* Trade-in & instalment requests                                     */
/* ------------------------------------------------------------------ */

export async function replyTradeIn(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  const status = str(formData, "status", 20) as "new" | "reviewing" | "replied" | "closed";
  const offerAmount = optionalNum(formData, "offerAmount");
  const adminReply = str(formData, "adminReply", 800);
  if (!id) fail("/admin/requests", "Missing request");
  const db = await getDb();
  await db
    .update(tradeIns)
    .set({
      status: ["new", "reviewing", "replied", "closed"].includes(status) ? status : "reviewing",
      offerAmount,
      adminReply: adminReply || null,
      updatedAt: new Date(),
    })
    .where(eq(tradeIns.id, id));
  go("/admin/requests", { ok: "Trade-in request updated" });
}

export async function replyInstalment(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  const status = str(formData, "status", 20);
  const adminReply = str(formData, "adminReply", 800);
  if (!id) fail("/admin/requests", "Missing request");
  const db = await getDb();
  await db
    .update(instalmentRequests)
    .set({
      status: ["new", "reviewing", "replied", "closed"].includes(status)
        ? (status as "new" | "reviewing" | "replied" | "closed")
        : "reviewing",
      adminReply: adminReply || null,
      updatedAt: new Date(),
    })
    .where(eq(instalmentRequests.id, id));
  go("/admin/requests", { ok: "Instalment request updated" });
}

/* ------------------------------------------------------------------ */
/* Reviews & Q&A                                                      */
/* ------------------------------------------------------------------ */

export async function moderateReview(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  const status = str(formData, "status", 20);
  if (!id || !["pending", "approved", "hidden"].includes(status)) {
    fail("/admin/reviews", "Invalid review update");
  }
  const db = await getDb();
  const [review] = await db
    .select({ productId: reviews.productId })
    .from(reviews)
    .where(eq(reviews.id, id))
    .limit(1);
  if (!review) fail("/admin/reviews", "Review not found");

  await db
    .update(reviews)
    .set({ status: status as "pending" | "approved" | "hidden" })
    .where(eq(reviews.id, id));

  // Roll approved review stats back up onto the product.
  const agg = await db
    .select({
      n: count(),
      avg: sql<number>`coalesce(avg(${reviews.rating}), 0)`,
    })
    .from(reviews)
    .where(and(eq(reviews.productId, review.productId), eq(reviews.status, "approved")));
  const n = Number(agg[0]?.n ?? 0);
  const avg = Number(agg[0]?.avg ?? 0);
  await db
    .update(products)
    .set({
      rating: n > 0 ? Math.round(avg * 10) / 10 : 0,
      reviewCount: n,
    })
    .where(eq(products.id, review.productId));

  refreshStore();
  go("/admin/reviews", { ok: `Review ${status}` });
}

export async function answerQuestion(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id", 40);
  const answer = str(formData, "answer", 800);
  if (!id || answer.length < 2) fail("/admin/reviews", "Write an answer first");
  const db = await getDb();
  await db
    .update(questions)
    .set({ answer, answeredAt: new Date() })
    .where(eq(questions.id, id));
  refreshStore();
  go("/admin/reviews", { ok: "Answer published" });
}

/* ------------------------------------------------------------------ */
/* Unused helpers kept for future bulk actions                        */
/* ------------------------------------------------------------------ */

export async function _bulkRestock(productIds: string[]) {
  await requireAdmin();
  if (productIds.length === 0) return;
  const db = await getDb();
  await db
    .select({ id: products.id })
    .from(products)
    .where(inArray(products.id, productIds));
}
