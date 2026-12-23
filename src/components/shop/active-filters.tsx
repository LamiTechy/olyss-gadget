import Link from "next/link";
import { X } from "lucide-react";
import { shopHref, type ShopParams } from "@/components/shop/url";
import { conditionLabel, naira, nairaRange } from "@/lib/utils";
import type { CategoryTile } from "@/lib/catalogue";

export function ActiveFilters({
  params,
  categories,
}: {
  params: ShopParams;
  categories: CategoryTile[];
  facets?: unknown;
}) {
  const chips: { key: string; label: string; href: string }[] = [];

  if (params.q) {
    chips.push({
      key: "q",
      label: `“${params.q}”`,
      href: shopHref(params, { q: "", page: 1 }),
    });
  }
  if (params.category) {
    const cat = categories.find((c) => c.slug === params.category);
    chips.push({
      key: "category",
      label: cat?.name ?? params.category,
      href: shopHref(params, { category: "", page: 1 }),
    });
  }
  for (const brand of params.brands) {
    chips.push({
      key: `brand:${brand}`,
      label: brand,
      href: shopHref(params, {
        brands: params.brands.filter((b) => b !== brand),
        page: 1,
      }),
    });
  }
  for (const cond of params.conditions) {
    chips.push({
      key: `cond:${cond}`,
      label: conditionLabel(cond),
      href: shopHref(params, {
        conditions: params.conditions.filter((c) => c !== cond),
        page: 1,
      }),
    });
  }
  for (const value of params.storage) {
    chips.push({
      key: `storage:${value}`,
      label: value,
      href: shopHref(params, {
        storage: params.storage.filter((s) => s !== value),
        page: 1,
      }),
    });
  }
  for (const value of params.ram) {
    chips.push({
      key: `ram:${value}`,
      label: `${value} RAM`,
      href: shopHref(params, {
        ram: params.ram.filter((s) => s !== value),
        page: 1,
      }),
    });
  }
  for (const value of params.colour) {
    chips.push({
      key: `colour:${value}`,
      label: value,
      href: shopHref(params, {
        colour: params.colour.filter((s) => s !== value),
        page: 1,
      }),
    });
  }
  if (params.min != null || params.max != null) {
    const label =
      params.min != null && params.max != null
        ? nairaRange(params.min, params.max)
        : params.min != null
          ? `From ${naira(params.min)}`
          : `Up to ${naira(params.max!)}`;
    chips.push({
      key: "price",
      label,
      href: shopHref(params, { min: undefined, max: undefined, page: 1 }),
    });
  }
  if (params.minBattery != null) {
    chips.push({
      key: "battery",
      label: `Battery ${params.minBattery}%+`,
      href: shopHref(params, { minBattery: undefined, page: 1 }),
    });
  }
  if (params.inStock) {
    chips.push({
      key: "instock",
      label: "In stock",
      href: shopHref(params, { inStock: false, page: 1 }),
    });
  }
  if (params.onSale) {
    chips.push({
      key: "sale",
      label: "On sale",
      href: shopHref(params, { onSale: false, page: 1 }),
    });
  }
  if (params.warranty) {
    chips.push({
      key: "warranty",
      label: "With warranty",
      href: shopHref(params, { warranty: false, page: 1 }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <Link
          key={chip.key}
          href={chip.href}
          className="inline-flex items-center gap-1.5 rounded-full bg-chip py-1.5 pl-3 pr-2.5 text-xs font-semibold text-ink-2 transition hover:bg-sunken hover:text-ink"
        >
          {chip.label}
          <X className="h-3.5 w-3.5" aria-hidden />
          <span className="sr-only">Remove filter</span>
        </Link>
      ))}
      <Link
        href="/shop"
        className="text-xs font-bold text-accent transition hover:underline"
      >
        Clear all
      </Link>
    </div>
  );
}
