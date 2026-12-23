import type { ProductFilters, ProductCondition, ProductSort } from "@/lib/catalogue";

export type ShopParams = {
  q: string;
  category: string;
  brands: string[];
  conditions: ProductCondition[];
  min?: number;
  max?: number;
  storage: string[];
  ram: string[];
  colour: string[];
  minBattery?: number;
  warranty: boolean;
  inStock: boolean;
  onSale: boolean;
  sort: ProductSort;
  page: number;
};

const SORTS: ProductSort[] = [
  "relevance",
  "bestselling",
  "price-asc",
  "price-desc",
  "newest",
];

const CONDITIONS: ProductCondition[] = [
  "new",
  "uk_used",
  "refurbished",
  "open_box",
];

export const SHOP_PAGE_SIZE = 12;

function pick(sp: Record<string, string | string[] | undefined>, key: string) {
  const v = sp[key];
  return Array.isArray(v) ? v[0] : v;
}

function num(v?: string) {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
}

function list(v?: string, max = 12) {
  return (v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max);
}

export function defaultSort(q: string): ProductSort {
  return q ? "relevance" : "bestselling";
}

export function parseShopParams(
  sp: Record<string, string | string[] | undefined>
): ShopParams {
  const q = (pick(sp, "q") ?? "").trim().slice(0, 80);
  const category = (pick(sp, "category") ?? "").trim().slice(0, 40);
  const brands = list(pick(sp, "brand"), 10);
  const conditions = list(pick(sp, "condition"), 4).filter(
    (s): s is ProductCondition => (CONDITIONS as string[]).includes(s)
  );
  const sortRaw = pick(sp, "sort") ?? "";
  const sort = (SORTS as string[]).includes(sortRaw)
    ? (sortRaw as ProductSort)
    : defaultSort(q);
  const page = Math.max(
    1,
    Math.min(999, parseInt(pick(sp, "page") ?? "1", 10) || 1)
  );

  return {
    q,
    category,
    brands,
    conditions,
    min: num(pick(sp, "min")),
    max: num(pick(sp, "max")),
    storage: list(pick(sp, "storage")),
    ram: list(pick(sp, "ram")),
    colour: list(pick(sp, "colour")),
    minBattery: num(pick(sp, "battery")),
    warranty: pick(sp, "warranty") === "1",
    inStock: pick(sp, "instock") === "1",
    onSale: pick(sp, "sale") === "1",
    sort,
    page,
  };
}

/** Build a /shop URL, omitting defaults. `undefined` clears a value. */
export function shopHref(p: ShopParams, patch: Partial<ShopParams> = {}): string {
  const next = { ...p, ...patch };
  const sp = new URLSearchParams();
  if (next.q) sp.set("q", next.q);
  if (next.category) sp.set("category", next.category);
  if (next.brands.length) sp.set("brand", next.brands.join(","));
  if (next.conditions.length) sp.set("condition", next.conditions.join(","));
  if (next.min != null) sp.set("min", String(next.min));
  if (next.max != null) sp.set("max", String(next.max));
  if (next.storage.length) sp.set("storage", next.storage.join(","));
  if (next.ram.length) sp.set("ram", next.ram.join(","));
  if (next.colour.length) sp.set("colour", next.colour.join(","));
  if (next.minBattery != null) sp.set("battery", String(next.minBattery));
  if (next.warranty) sp.set("warranty", "1");
  if (next.inStock) sp.set("instock", "1");
  if (next.onSale) sp.set("sale", "1");
  if (next.sort !== defaultSort(next.q)) sp.set("sort", next.sort);
  if (next.page > 1) sp.set("page", String(next.page));
  const qs = sp.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

/** Query string for /api/catalogue (no `page` — the grid adds it). */
export function shopQueryString(p: ShopParams): string {
  return shopHref(p, { page: 1 }).replace(/^\/shop\??/, "");
}

export function toFilters(p: ShopParams, pageSize = SHOP_PAGE_SIZE): ProductFilters {
  return {
    q: p.q || undefined,
    categorySlug: p.category || undefined,
    brands: p.brands,
    conditions: p.conditions,
    minPrice: p.min,
    maxPrice: p.max,
    storage: p.storage,
    ram: p.ram,
    colour: p.colour,
    minBattery: p.minBattery,
    warranty: p.warranty,
    inStock: p.inStock,
    onSale: p.onSale,
    sort: p.sort,
    page: p.page,
    pageSize,
  };
}
