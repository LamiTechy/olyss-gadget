import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { getDb } from "@/db";
import { conditionLabel, naira } from "@/lib/utils";
import {
  bundles,
  categories,
  flashSales,
  productCondition,
  productVariants,
  products,
  questions,
  reviews,
} from "@/db/schema";

export type ProductCondition = (typeof productCondition.enumValues)[number];

export type ProductSort =
  | "relevance"
  | "bestselling"
  | "price-asc"
  | "price-desc"
  | "newest";

export type ProductImage = { url: string; alt?: string };

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  condition: ProductCondition;
  price: number;
  compareAtPrice: number | null;
  images: ProductImage[];
  rating: number;
  reviewCount: number;
  soldCount: number;
  stock: number;
  featured: boolean;
  justDropped: boolean;
  categorySlug: string;
  categoryName: string;
};

export type CategoryTile = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  icon: string;
  count: number;
};

export type FacetValue = { value: string; count: number };

export type ProductFilters = {
  q?: string;
  categorySlug?: string;
  brands?: string[];
  conditions?: ProductCondition[];
  minPrice?: number;
  maxPrice?: number;
  storage?: string[];
  ram?: string[];
  colour?: string[];
  minBattery?: number;
  warranty?: boolean;
  inStock?: boolean;
  onSale?: boolean;
  sort?: ProductSort;
  page?: number;
  pageSize?: number;
};

export type ProductListResult = {
  items: ProductCardData[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export type FlashSaleData = {
  id: string;
  title: string;
  subtitle: string | null;
  percentOff: number;
  endsAt: string;
  products: ProductCardData[];
};

const cardColumns = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  brand: products.brand,
  condition: products.condition,
  price: products.price,
  compareAtPrice: products.compareAtPrice,
  images: products.images,
  rating: products.rating,
  reviewCount: products.reviewCount,
  soldCount: products.soldCount,
  stock: products.stock,
  featured: products.featured,
  justDropped: products.justDropped,
  categorySlug: categories.slug,
  categoryName: categories.name,
};

type CardRow = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  condition: ProductCondition;
  price: number;
  compareAtPrice: number | null;
  images: unknown;
  rating: number;
  reviewCount: number;
  soldCount: number;
  stock: number;
  featured: boolean;
  justDropped: boolean;
  categorySlug: string;
  categoryName: string;
};

function toCard(row: CardRow): ProductCardData {
  const images = Array.isArray(row.images) ? (row.images as ProductImage[]) : [];
  return { ...row, images };
}

/** Escape LIKE wildcards in user input (Postgres uses backslash as escape). */
function escapeLike(input: string) {
  return input.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/** FTS (phrase/word aware) OR substring fallback — no pg_trgm available. */
function searchMatch(q: string): SQL | undefined {
  const term = q.trim();
  if (!term) return undefined;
  const like = `%${escapeLike(term)}%`;
  return or(
    sql`to_tsvector('english', ${products.searchText}) @@ websearch_to_tsquery('english', ${term})`,
    ilike(products.name, like),
    ilike(products.brand, like),
    ilike(products.searchText, like)
  );
}

function rankExpr(q: string) {
  return sql<number>`ts_rank(to_tsvector('english', ${products.searchText}), websearch_to_tsquery('english', ${q.trim()}))`;
}

type WhereOmit = "brands" | "conditions" | "price" | "category" | "q";

/** EXISTS on variants so one filter dimension never duplicates product rows. */
function variantExists(column: "storage" | "ram" | "colour", values: string[]): SQL {
  const list = sql.join(
    values.map((v) => sql`${v}`),
    sql`, `
  );
  return sql`exists (select 1 from product_variants v where v.product_id = ${products.id} and v.archived = false and v.${sql.raw(column)} in (${list}))`;
}

function buildWhere(f: ProductFilters, omit: WhereOmit[] = []): SQL {
  const conds: (SQL | undefined)[] = [eq(products.archived, false)];

  if (!omit.includes("category") && f.categorySlug) {
    conds.push(eq(categories.slug, f.categorySlug));
  }
  if (!omit.includes("brands") && f.brands?.length) {
    conds.push(inArray(products.brand, f.brands));
  }
  if (!omit.includes("conditions") && f.conditions?.length) {
    conds.push(inArray(products.condition, f.conditions));
  }
  if (!omit.includes("price") && f.minPrice != null) {
    conds.push(gte(products.price, f.minPrice));
  }
  if (!omit.includes("price") && f.maxPrice != null) {
    conds.push(lte(products.price, f.maxPrice));
  }
  if (!omit.includes("q") && f.q) {
    const match = searchMatch(f.q);
    if (match) conds.push(match);
  }

  if (f.warranty) conds.push(sql`${products.warrantyMonths} > 0`);
  if (f.inStock) conds.push(sql`${products.stock} > 0`);
  if (f.onSale) {
    conds.push(
      sql`${products.compareAtPrice} is not null and ${products.compareAtPrice} > ${products.price}`
    );
  }
  if (f.minBattery != null) {
    conds.push(sql`${products.batteryHealth} >= ${f.minBattery}`);
  }
  if (f.storage?.length) conds.push(variantExists("storage", f.storage));
  if (f.ram?.length) conds.push(variantExists("ram", f.ram));
  if (f.colour?.length) conds.push(variantExists("colour", f.colour));

  // `conds` always contains the archived check.
  return and(...conds)!;
}

function orderByFor(f: ProductFilters): SQL[] {
  const sort = f.sort ?? (f.q ? "relevance" : "bestselling");
  const order: SQL[] = [];
  if (sort === "relevance" && f.q) order.push(desc(rankExpr(f.q)));
  else if (sort === "price-asc") order.push(asc(products.price));
  else if (sort === "price-desc") order.push(desc(products.price));
  else if (sort === "newest") order.push(desc(products.createdAt));
  else order.push(desc(products.soldCount));
  order.push(desc(products.rating), asc(products.name));
  return order;
}

export async function listProducts(f: ProductFilters): Promise<ProductListResult> {
  const db = await getDb();
  const pageSize = f.pageSize ?? 12;
  const page = Math.max(1, f.page ?? 1);
  const where = buildWhere(f);
  const join = { on: eq(products.categoryId, categories.id) } as const;

  const [totalRows, rows] = await Promise.all([
    db
      .select({ value: count() })
      .from(products)
      .innerJoin(categories, join.on)
      .where(where),
    db
      .select(cardColumns)
      .from(products)
      .innerJoin(categories, join.on)
      .where(where)
      .orderBy(...orderByFor(f))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  const total = totalRows[0]?.value ?? 0;
  return {
    items: rows.map((r) => toCard(r as CardRow)),
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export type FacetResult = {
  brands: FacetValue[];
  conditions: { value: ProductCondition; count: number }[];
  price: { min: number; max: number };
  storage: FacetValue[];
  ram: FacetValue[];
  colour: FacetValue[];
};

function tally(values: (string | null)[]): FacetValue[] {
  const map = new Map<string, number>();
  for (const v of values) {
    if (!v) continue;
    map.set(v, (map.get(v) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

/** Facet counts — each dimension ignores its own filter so options stay selectable. */
export async function getFacets(f: ProductFilters): Promise<FacetResult> {
  const db = await getDb();
  const join = { on: eq(products.categoryId, categories.id) } as const;

  const [brandRows, conditionRows, priceRows, variantRows] = await Promise.all([
    db
      .select({ value: products.brand, count: count() })
      .from(products)
      .innerJoin(categories, join.on)
      .where(buildWhere(f, ["brands"]))
      .groupBy(products.brand)
      .orderBy(desc(count()), asc(products.brand)),
    db
      .select({ value: products.condition, count: count() })
      .from(products)
      .innerJoin(categories, join.on)
      .where(buildWhere(f, ["conditions"]))
      .groupBy(products.condition)
      .orderBy(desc(count()), asc(products.condition)),
    db
      .select({
        min: sql<number>`coalesce(min(${products.price}), 0)`,
        max: sql<number>`coalesce(max(${products.price}), 0)`,
      })
      .from(products)
      .innerJoin(categories, join.on)
      .where(buildWhere(f, ["price"])),
    db
      .select({
        storage: productVariants.storage,
        ram: productVariants.ram,
        colour: productVariants.colour,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(
        and(
          eq(products.archived, false),
          eq(productVariants.archived, false)
        )
      ),
  ]);

  return {
    brands: brandRows.map((r) => ({ value: r.value, count: r.count })),
    conditions: conditionRows.map((r) => ({
      value: r.value as ProductCondition,
      count: r.count,
    })),
    price: { min: priceRows[0]?.min ?? 0, max: priceRows[0]?.max ?? 0 },
    storage: tally(variantRows.map((r) => r.storage)),
    ram: tally(variantRows.map((r) => r.ram)),
    colour: tally(variantRows.map((r) => r.colour)),
  };
}

/** Category tiles with product counts (ignores current filters). */
export async function listCategories(): Promise<CategoryTile[]> {
  const db = await getDb();
  const rows = await db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      tagline: categories.tagline,
      icon: categories.icon,
      count: count(),
    })
    .from(categories)
    .leftJoin(
      products,
      and(eq(products.categoryId, categories.id), eq(products.archived, false))
    )
    .where(eq(categories.archived, false))
    .groupBy(categories.id)
    .orderBy(categories.position, categories.name);
  return rows;
}

async function cardList(
  where: SQL,
  order: SQL[],
  limit = 8
): Promise<ProductCardData[]> {
  const db = await getDb();
  const rows = await db
    .select(cardColumns)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(where)
    .orderBy(...order)
    .limit(limit);
  return rows.map((r) => toCard(r as CardRow));
}

/** Active flash sale with discounted products (productIds stores slugs). */
export async function getFlashSale(): Promise<FlashSaleData | null> {
  const db = await getDb();
  // Window check happens in SQL (now()) — a JS Date here would be an
  // unstable value while prerendering.
  const rows = await db
    .select()
    .from(flashSales)
    .where(
      and(
        eq(flashSales.active, true),
        lte(flashSales.startsAt, sql`now()`),
        gte(flashSales.endsAt, sql`now()`)
      )
    )
    .orderBy(flashSales.position, flashSales.id)
    .limit(1);

  const sale = rows[0];
  if (!sale) return null;

  const percentOff = sale.percentOff ?? 0;
  const ids = Array.isArray(sale.productIds)
    ? (sale.productIds as string[])
    : [];

  let productsInSale: ProductCardData[] = [];
  if (ids.length > 0) {
    const saleRows = await db
      .select(cardColumns)
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(and(eq(products.archived, false), inArray(products.id, ids)))
      .orderBy(desc(products.soldCount))
      .limit(12);
    productsInSale = saleRows.map((r) => {
      const card = toCard(r as CardRow);
      const salePrice = Math.round((card.price * (100 - percentOff)) / 100);
      return { ...card, price: salePrice, compareAtPrice: card.price };
    });
  }

  return {
    id: sale.id,
    title: sale.title,
    subtitle: sale.subtitle,
    percentOff,
    endsAt: sale.endsAt.toISOString(),
    products: productsInSale,
  };
}

export function getFeatured(limit = 8) {
  return cardList(
    and(eq(products.archived, false), eq(products.featured, true))!,
    [desc(products.soldCount), asc(products.name)],
    limit
  );
}

export function getJustDropped(limit = 8) {
  return cardList(
    and(eq(products.archived, false), eq(products.justDropped, true))!,
    [desc(products.createdAt), desc(products.soldCount)],
    limit
  );
}

export function getBestsellers(limit = 8) {
  return cardList(eq(products.archived, false)!, [
    desc(products.soldCount),
    desc(products.rating),
  ], limit);
}

export type SearchSuggestion = {
  slug: string;
  name: string;
  brand: string;
  condition: string;
  price: number;
  image: string;
};

/** Top matches for the search overlay / API. */
export async function searchSuggestions(
  q: string,
  limit = 8
): Promise<SearchSuggestion[]> {
  const match = searchMatch(q);
  if (!match) return [];

  const db = await getDb();
  const rows = await db
    .select(cardColumns)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.archived, false), match))
    .orderBy(desc(rankExpr(q)), desc(products.soldCount), asc(products.name))
    .limit(limit);

  return rows.map((r) => {
    const card = toCard(r as CardRow);
    return {
      slug: card.slug,
      name: card.name,
      brand: card.brand,
      condition: card.condition,
      price: card.price,
      image: card.images[0]?.url ?? "/icon-192.png",
    };
  });
}

export type SpecItem = { label: string; value: string };
export type SpecGroup = { group: string; items: SpecItem[] };

export type ProductVariantData = {
  id: string;
  storage: string | null;
  ram: string | null;
  colour: string | null;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  position: number;
};

export type InspectionLine = { label: string; status: "pass" | "note" };

export type ProductDetail = ProductCardData & {
  summary: string | null;
  description: string | null;
  keySpecs: string[];
  specs: SpecGroup[];
  warrantyMonths: number;
  lowStockAt: number;
  batteryHealth: number | null;
  inspection: InspectionLine[] | null;
  networkLock: string | null;
  accountLock: string | null;
  viewCount: number;
  createdAt: string;
  variants: ProductVariantData[];
};

export type ProductReview = {
  id: string;
  authorName: string;
  authorLocation: string | null;
  rating: number;
  title: string | null;
  body: string;
  photos: string[];
  createdAt: string;
};

export type ProductQuestion = {
  id: string;
  question: string;
  answer: string | null;
  askedBy: string | null;
  answeredAt: string | null;
  createdAt: string;
};

/** Lean row used by the wishlist/compare API — card fields plus a few extras. */
export type ProductSummary = ProductCardData & {
  warrantyMonths: number;
  keySpecs: string[];
};

function asJsonArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

/** Full product detail (with variants) for the product page. */
export async function getProduct(slug: string): Promise<ProductDetail | null> {
  const db = await getDb();
  const [rows, variantRows] = await Promise.all([
    db
      .select({
        ...cardColumns,
        summary: products.summary,
        description: products.description,
        keySpecs: products.keySpecs,
        specs: products.specs,
        warrantyMonths: products.warrantyMonths,
        lowStockAt: products.lowStockAt,
        batteryHealth: products.batteryHealth,
        inspection: products.inspection,
        networkLock: products.networkLock,
        accountLock: products.accountLock,
        viewCount: products.viewCount,
        createdAt: products.createdAt,
      })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(and(eq(products.slug, slug), eq(products.archived, false)))
      .limit(1),
    db
      .select()
      .from(productVariants)
      .where(
        and(
          eq(productVariants.productId, slug),
          eq(productVariants.archived, false)
        )
      )
      .orderBy(productVariants.position),
  ]);

  const row = rows[0];
  if (!row) return null;

  return {
    ...toCard(row as CardRow),
    summary: row.summary,
    description: row.description,
    keySpecs: asJsonArray<string>(row.keySpecs),
    specs: asJsonArray<SpecGroup>(row.specs),
    warrantyMonths: row.warrantyMonths,
    lowStockAt: row.lowStockAt,
    batteryHealth: row.batteryHealth,
    inspection: asJsonArray<InspectionLine>(row.inspection).length
      ? (row.inspection as InspectionLine[])
      : null,
    networkLock: row.networkLock,
    accountLock: row.accountLock,
    viewCount: row.viewCount,
    createdAt: row.createdAt.toISOString(),
    variants: variantRows.map((v) => ({
      id: v.id,
      storage: v.storage,
      ram: v.ram,
      colour: v.colour,
      price: v.price,
      compareAtPrice: v.compareAtPrice,
      stock: v.stock,
      position: v.position,
    })),
  };
}

/** Same-category products for the "You may also like" rail. */
export function getRelated(
  product: { id: string; categorySlug: string },
  limit = 8
): Promise<ProductCardData[]> {
  return cardList(
    and(
      eq(products.archived, false),
      eq(categories.slug, product.categorySlug),
      ne(products.id, product.id)
    )!,
    [desc(products.soldCount), desc(products.rating), asc(products.name)],
    limit
  );
}

/** Approved reviews, newest first. */
export async function getReviews(
  productId: string,
  limit = 20
): Promise<ProductReview[]> {
  const db = await getDb();
  const rows = await db
    .select({
      id: reviews.id,
      authorName: reviews.authorName,
      authorLocation: reviews.authorLocation,
      rating: reviews.rating,
      title: reviews.title,
      body: reviews.body,
      photos: reviews.photos,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .where(
      and(eq(reviews.productId, productId), eq(reviews.status, "approved"))
    )
    .orderBy(desc(reviews.createdAt))
    .limit(limit);

  return rows.map((r) => ({
    ...r,
    photos: Array.isArray(r.photos) ? (r.photos as string[]) : [],
    createdAt: r.createdAt.toISOString(),
  }));
}

/** Questions and answers for a product (answered ones first). */
export async function getQuestions(
  productId: string,
  limit = 12
): Promise<ProductQuestion[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(questions)
    .where(eq(questions.productId, productId))
    .orderBy(
      sql`${questions.answer} is null`,
      desc(questions.createdAt)
    )
    .limit(limit);
  return rows.map((r) => ({
    id: r.id,
    question: r.question,
    answer: r.answer,
    askedBy: r.askedBy,
    answeredAt: r.answeredAt ? r.answeredAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));
}

/** All active product slugs — powers generateStaticParams for the product route. */
export async function getProductSlugs(): Promise<string[]> {
  const db = await getDb();
  const rows = await db
    .select({ slug: products.slug })
    .from(products)
    .where(eq(products.archived, false));
  return rows.map((r) => r.slug);
}

/** Fetch several products by slug (wishlist prices, compare table). */
export async function getProductsBySlugs(
  slugs: string[]
): Promise<ProductSummary[]> {
  if (slugs.length === 0) return [];
  const db = await getDb();
  const rows = await db
    .select({
      ...cardColumns,
      warrantyMonths: products.warrantyMonths,
      keySpecs: products.keySpecs,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.archived, false), inArray(products.slug, slugs)));

  return rows.map((r) => ({
    ...toCard(r as CardRow),
    warrantyMonths: r.warrantyMonths,
    keySpecs: asJsonArray<string>(r.keySpecs),
  }));
}

export type ReviewWallItem = {
  id: string;
  authorName: string;
  authorLocation: string | null;
  rating: number;
  title: string | null;
  body: string;
  photos: string[];
  createdAt: string;
  productName: string;
  productSlug: string;
};

/** Approved reviews across the catalogue — powers the reviews wall. */
export async function listReviewWall(limit = 24): Promise<ReviewWallItem[]> {
  const db = await getDb();
  const rows = await db
    .select({
      id: reviews.id,
      authorName: reviews.authorName,
      authorLocation: reviews.authorLocation,
      rating: reviews.rating,
      title: reviews.title,
      body: reviews.body,
      photos: reviews.photos,
      createdAt: reviews.createdAt,
      productName: products.name,
      productSlug: products.slug,
    })
    .from(reviews)
    .innerJoin(products, eq(reviews.productId, products.id))
    .where(and(eq(reviews.status, "approved"), eq(products.archived, false)))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);

  return rows.map((r) => ({
    ...r,
    photos: Array.isArray(r.photos) ? (r.photos as string[]) : [],
    createdAt: r.createdAt.toISOString(),
  }));
}

/* ------------------------------------------------------------------ */
/* Home rails, deals & bundles                                        */
/* ------------------------------------------------------------------ */

/** Newest stock first (home "New Arrivals"). */
export function getNewArrivals(limit = 8) {
  return cardList(eq(products.archived, false)!, [
    desc(products.createdAt),
    desc(products.soldCount),
  ], limit);
}

/** Products carrying a tag such as "iphones", "samsung", "uk-used", "audio". */
export function getByTag(tag: string, limit = 8) {
  const blob = JSON.stringify([tag]);
  return cardList(
    and(
      eq(products.archived, false),
      sql`${products.tags} @> ${blob}::jsonb`
    )!,
    [desc(products.soldCount), desc(products.rating)],
    limit
  );
}

/** Phones at or below a Naira price cap ("Phones under ₦300,000"). */
export function getPhonesUnder(maxPrice: number, limit = 8) {
  return cardList(
    and(
      eq(products.archived, false),
      eq(categories.slug, "phones"),
      lte(products.price, maxPrice)
    )!,
    [desc(products.soldCount), desc(products.rating)],
    limit
  );
}

/** Products with a "was" price higher than the current price. */
export function getOnSale(limit = 12) {
  return cardList(
    and(
      eq(products.archived, false),
      sql`${products.compareAtPrice} is not null and ${products.compareAtPrice} > ${products.price}`
    )!,
    [desc(sql`${products.compareAtPrice} - ${products.price}`), desc(products.soldCount)],
    limit
  );
}

/** Open-box and refurbished units — the clearance shelf. */
export function getClearance(limit = 8) {
  return cardList(
    and(
      eq(products.archived, false),
      inArray(products.condition, ["open_box", "refurbished"])
    )!,
    [desc(sql`coalesce(${products.compareAtPrice}, ${products.price}) - ${products.price}`), desc(products.soldCount)],
    limit
  );
}

/** Good pairings for the "Frequently bought together" rail. */
export async function getFrequentlyBoughtWith(product: {
  id: string;
  categorySlug: string;
}): Promise<ProductCardData[]> {
  const accessoryCategories =
    product.categorySlug === "audio" || product.categorySlug === "smartwatches"
      ? ["phones", "tablets"]
      : ["audio", "smartwatches"];
  for (const cat of accessoryCategories) {
    const items = await cardList(
      and(
        eq(products.archived, false),
        eq(categories.slug, cat),
        ne(products.id, product.id)
      )!,
      [desc(products.soldCount), desc(products.rating)],
      1
    );
    if (items.length > 0) return items;
  }
  return [];
}

export type BundleData = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  products: ProductCardData[];
};

/** Active bundles with their product cards. */
export async function getBundles(): Promise<BundleData[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(bundles)
    .where(eq(bundles.active, true))
    .orderBy(bundles.position, bundles.id);
  if (rows.length === 0) return [];

  const ids = [
    ...new Set(
      rows.flatMap((r) =>
        Array.isArray(r.productIds) ? (r.productIds as string[]) : []
      )
    ),
  ];
  if (ids.length === 0) return rows.map((r) => ({ ...r, products: [] }));

  const cardRows = await db
    .select(cardColumns)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.archived, false), inArray(products.id, ids)));
  const byId = new Map(
    cardRows.map((r) => [r.id, toCard(r as CardRow)])
  );

  return rows.map((r) => {
    const bundleIds = Array.isArray(r.productIds) ? (r.productIds as string[]) : [];
    return {
      id: r.id,
      name: r.name,
      description: r.description,
      price: r.price,
      compareAtPrice: r.compareAtPrice,
      products: bundleIds
        .map((id) => byId.get(id))
        .filter((p): p is ProductCardData => Boolean(p)),
    };
  });
}

/* ------------------------------------------------------------------ */
/* Find My Gadget quiz                                                */
/* ------------------------------------------------------------------ */

export type FinderBudget = "under-200k" | "200-400k" | "400-700k" | "700k-plus" | "any";
export type FinderUse = "photos" | "gaming" | "social" | "school" | "work" | "battery";
export type FinderCondition = "any" | ProductCondition;

export type FinderAnswers = {
  budget: FinderBudget;
  use: FinderUse;
  brand: string;
  condition: FinderCondition;
};

export type FinderResult = { product: ProductCardData; reason: string };

const FINDER_CAPS: Record<FinderBudget, number | undefined> = {
  "under-200k": 200_000,
  "200-400k": 400_000,
  "400-700k": 700_000,
  "700k-plus": undefined,
  any: undefined,
};

const FINDER_USE_TAGS: Record<FinderUse, string[]> = {
  photos: ["photos", "feature-phones", "flagship"],
  gaming: ["gaming", "flagship"],
  social: ["bestsellers", "on-sale"],
  school: ["budget", "tablets", "under-300k"],
  work: ["tablets", "flagship", "bestsellers"],
  battery: ["budget", "under-300k"],
};

const FINDER_USE_LABEL: Record<FinderUse, string> = {
  photos: "taking great photos",
  gaming: "gaming",
  social: "social media and everyday apps",
  school: "school and study",
  work: "work and productivity",
  battery: "long battery life",
};

/**
 * Scores the live catalogue against the quiz answers and returns the top
 * three matches, each with a plain-language "why this suits you" line.
 */
export async function recommendProducts(
  answers: FinderAnswers,
  count = 3
): Promise<FinderResult[]> {
  const db = await getDb();
  const rows = await db
    .select({
      ...cardColumns,
      tags: products.tags,
      warrantyMonths: products.warrantyMonths,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.archived, false));

  const cap = FINDER_CAPS[answers.budget];
  const min = answers.budget === "700k-plus" ? 700_000 : undefined;
  const useTags = new Set(FINDER_USE_TAGS[answers.use]);

  type Scored = {
    product: ProductCardData;
    score: number;
    acceptsBudget: boolean;
    acceptsCondition: boolean;
    acceptsBrand: boolean;
    useMatched: boolean;
  };

  const scored: Scored[] = rows.map((row) => {
    const product = toCard(row as CardRow);
    const tags = Array.isArray(row.tags) ? (row.tags as string[]) : [];
    const acceptsBudget =
      cap == null ? (min != null ? product.price >= min : true) : product.price <= cap;
    const acceptsCondition =
      answers.condition === "any" || product.condition === answers.condition;
    const acceptsBrand =
      !answers.brand || answers.brand === "any" || product.brand === answers.brand;
    const tagMatches = tags.filter((t) => useTags.has(t)).length;
    const useMatched = tagMatches > 0;

    let score = 0;
    score += tagMatches * 2;
    if (acceptsBrand) score += 6;
    if (acceptsCondition) score += 4;
    if (acceptsBudget) score += 5;
    if (useMatched) score += 3;
    if (product.stock > 0) score += 2;
    score += product.rating;
    score += Math.min(product.soldCount, 200) / 100;

    return { product, score, acceptsBudget, acceptsCondition, acceptsBrand, useMatched };
  });

  // Prefer results that respect every preference; relax only if needed.
  const tiers: ((s: Scored) => boolean)[] = [
    (s) => s.acceptsBudget && s.acceptsCondition && s.acceptsBrand,
    (s) => s.acceptsBudget && s.acceptsCondition,
    (s) => s.acceptsBudget,
    () => true,
  ];

  const picked: Scored[] = [];
  const seen = new Set<string>();

  for (const tier of tiers) {
    const candidates = scored
      .filter((s) => !seen.has(s.product.id) && tier(s))
      .sort((a, b) => b.score - a.score);
    for (const candidate of candidates) {
      if (picked.length >= count) break;
      picked.push(candidate);
      seen.add(candidate.product.id);
    }
    if (picked.length >= count) break;
  }

  return picked.map(({ product, acceptsBudget, acceptsCondition, acceptsBrand, useMatched }) => {
    const reasons: string[] = [];
    if (answers.budget === "700k-plus" && product.price >= 700_000) {
      reasons.push("it's a proper flagship pick");
    } else if (cap != null && acceptsBudget) {
      reasons.push(`it fits your ${naira(cap)} budget at ${naira(product.price)}`);
    }
    if (acceptsBrand && answers.brand && answers.brand !== "any") {
      reasons.push(`it's the ${product.brand} you asked for`);
    }
    if (acceptsCondition && answers.condition !== "any") {
      reasons.push(`it's ${conditionLabel(product.condition).toLowerCase()} as you preferred`);
    }
    if (useMatched) {
      reasons.push(`great for ${FINDER_USE_LABEL[answers.use]}`);
    }
    if (reasons.length === 0) {
      reasons.push("a top-rated pick our customers love");
    }
    const first = reasons[0]!;
    const rest = reasons.slice(1);
    const text =
      `${first.charAt(0).toUpperCase()}${first.slice(1)}` +
      (rest.length ? `, ${rest.join(", ")}` : "");
    return { product, reason: `Why it suits you: ${text}.` };
  });
}
   
