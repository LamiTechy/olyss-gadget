"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { GitCompareArrows, ShoppingBag, X } from "lucide-react";
import { Badge, Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { Skeleton } from "@/components/ui/skeleton";
import { Stars } from "@/components/ui/stars";
import { useCart } from "@/lib/store/cart";
import { useCompare, type CompareProduct } from "@/lib/store/saved";
import { useHydrated } from "@/lib/store/hydrated";
import { useUI } from "@/lib/store/ui";
import { conditionLabel, pluralize } from "@/lib/utils";
import type { ProductSummary } from "@/lib/catalogue";

type Column = { item: CompareProduct; detail: ProductSummary | null };

export function CompareView() {
  const hydrated = useHydrated();
  const items = useCompare((s) => s.items);
  const remove = useCompare((s) => s.remove);
  const clear = useCompare((s) => s.clear);
  const addItem = useCart((s) => s.addItem);
  const setCartOpen = useUI((s) => s.setCartOpen);
  const toast = useUI((s) => s.toast);

  const [details, setDetails] = useState<ProductSummary[] | null>(null);
  const slugsKey = items.map((i) => i.slug).join(",");

  useEffect(() => {
    if (!hydrated || slugsKey === "") return;
    let cancelled = false;
    fetch(`/api/products?slugs=${encodeURIComponent(slugsKey)}`)
      .then((res) => res.json())
      .then((data: { items?: ProductSummary[] }) => {
        if (!cancelled) setDetails(data.items ?? []);
      })
      .catch(() => {
        if (!cancelled) setDetails([]);
      });
    return () => {
      cancelled = true;
    };
  }, [hydrated, slugsKey]);

  if (!hydrated) {
    return (
      <div aria-hidden className="mt-6 space-y-3">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-line bg-raised px-6 py-10 text-center">
        <GitCompareArrows
          className="mx-auto h-10 w-10 text-ink-3"
          aria-hidden
        />
        <h2 className="mt-3 font-display text-lg font-bold text-ink">
          Nothing to compare yet
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-ink-2">
          Open a product and tap Compare to line up gadgets side by side —
          up to 3 at a time.
        </p>
        <Link
          href="/shop"
          className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-accent px-6 text-sm font-semibold text-accent-contrast transition hover:bg-accent-strong"
        >
          Browse the shop
        </Link>
      </div>
    );
  }

  const bySlug = new Map((details ?? []).map((d) => [d.slug, d]));
  const columns: Column[] = items.map((item) => ({
    item,
    detail: bySlug.get(item.slug) ?? null,
  }));

  const rows: {
    label: string;
    render: (col: Column) => React.ReactNode;
  }[] = [
    {
      label: "Price",
      render: (col) =>
        col.detail ? (
          <Price
            price={col.detail.price}
            compareAt={col.detail.compareAtPrice}
            size="lg"
          />
        ) : (
          <Skeleton className="h-6 w-28" />
        ),
    },
    {
      label: "Condition",
      render: (col) => (
        <Badge tone={col.item.condition === "new" ? "success" : "warning"}>
          {conditionLabel(col.item.condition)}
        </Badge>
      ),
    },
    { label: "Brand", render: (col) => col.item.brand },
    {
      label: "Category",
      render: (col) => col.detail?.categoryName ?? "—",
    },
    {
      label: "Rating",
      render: (col) =>
        col.detail ? (
          col.detail.reviewCount > 0 ? (
            <span className="flex items-center gap-1.5">
              <Stars value={col.detail.rating} size="h-3.5 w-3.5" />
              <span className="tnum text-xs font-semibold text-ink">
                {col.detail.rating.toFixed(1)}
              </span>
              <span className="text-xs text-ink-3">
                ({col.detail.reviewCount})
              </span>
            </span>
          ) : (
            <span className="text-xs text-ink-3">
              {col.detail.soldCount} sold
            </span>
          )
        ) : (
          <Skeleton className="h-4 w-24" />
        ),
    },
    {
      label: "Stock",
      render: (col) =>
        col.detail ? (
          col.detail.stock > 0 ? (
            <span className="font-medium text-success">
              {col.detail.stock} in stock
            </span>
          ) : (
            <Badge tone="danger">Sold out</Badge>
          )
        ) : (
          <Skeleton className="h-5 w-20 rounded-full" />
        ),
    },
    {
      label: "Warranty",
      render: (col) =>
        col.detail ? (
          `${col.detail.warrantyMonths} months`
        ) : (
          <Skeleton className="h-4 w-20" />
        ),
    },
    {
      label: "Key specs",
      render: (col) =>
        col.detail ? (
          col.detail.keySpecs.length > 0 ? (
            <ul className="space-y-1 text-xs leading-relaxed text-ink-2">
              {col.detail.keySpecs.map((spec) => (
                <li key={spec}>{spec}</li>
              ))}
            </ul>
          ) : (
            "—"
          )
        ) : (
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        ),
    },
    {
      label: "",
      render: (col) =>
        col.detail ? (
          <Button
            size="sm"
            variant="secondary"
            disabled={col.detail.stock <= 0}
            onClick={() => {
              addItem({
                productId: col.detail!.id,
                slug: col.detail!.slug,
                name: col.detail!.name,
                brand: col.detail!.brand,
                image: col.detail!.images[0]?.url ?? "/icon-192.png",
                condition: col.detail!.condition,
                variantLabel: "Standard",
                variantKey: "base",
                price: col.detail!.price,
                compareAtPrice: col.detail!.compareAtPrice,
                maxStock: col.detail!.stock,
              });
              toast({
                message: "Added to cart",
                tone: "success",
                action: { label: "View cart", onClick: () => setCartOpen(true) },
              });
            }}
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden />
            Add to cart
          </Button>
        ) : (
          <Skeleton className="h-9 w-32 rounded-lg" />
        ),
    },
  ];

  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-ink-2">
          <span className="tnum font-semibold text-ink">
            {items.length}
          </span>{" "}
          of 3 {pluralize(items.length, "gadget")} selected
        </p>
        <button
          type="button"
          onClick={clear}
          className="text-sm font-semibold text-ink-3 transition hover:text-ink"
        >
          Clear all
        </button>
      </div>

      <div className="mt-3 overflow-x-auto pb-2">
        <div
          className="grid"
          style={{
            gridTemplateColumns: `120px repeat(${columns.length}, minmax(190px, 1fr))`,
            minWidth: `${120 + columns.length * 190}px`,
          }}
        >
          <div className="border-b border-line bg-sunken" />
          {columns.map((col) => (
            <div
              key={col.item.productId}
              className="border-b border-line bg-sunken p-3"
            >
              <div className="relative aspect-square overflow-hidden rounded-xl bg-sunken">
                <Image
                  src={col.item.image}
                  alt={col.item.name}
                  fill
                  sizes="190px"
                  className="object-cover"
                />
                <button
                  type="button"
                  aria-label={`Remove ${col.item.name} from compare`}
                  onClick={() => remove(col.item.productId)}
                  className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-inverse/70 text-ink-inverse backdrop-blur transition hover:bg-inverse"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
              <Link
                href={`/product/${col.item.slug}`}
                className="mt-2 line-clamp-2 block text-sm font-bold leading-snug text-ink transition hover:text-accent"
              >
                {col.item.name}
              </Link>
              <p className="mt-0.5 text-[0.68rem] font-bold uppercase tracking-wider text-ink-3">
                {col.item.brand}
              </p>
            </div>
          ))}

          {rows.map((row) => (
            <Fragment key={row.label || "actions"}>
              <div className="border-b border-line bg-sunken px-3 py-3 text-[0.68rem] font-bold uppercase tracking-wider text-ink-3">
                {row.label}
              </div>
              {columns.map((col) => (
                <div
                  key={`${row.label}-${col.item.productId}`}
                  className="border-b border-line px-3 py-3 text-sm text-ink"
                >
                  {row.render(col)}
                </div>
              ))}
            </Fragment>
          ))}
        </div>
      </div>
    </>
  );
}
