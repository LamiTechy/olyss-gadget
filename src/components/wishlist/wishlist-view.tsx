"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { GitCompareArrows, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Badge, Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/lib/store/cart";
import { useHydrated } from "@/lib/store/hydrated";
import { useCompare, useWishlist, type SavedProduct } from "@/lib/store/saved";
import { useUI } from "@/lib/store/ui";
import { naira, pluralize } from "@/lib/utils";
import { naming } from "@/lib/site";
import type { ProductSummary } from "@/lib/catalogue";

export function WishlistView() {
  const hydrated = useHydrated();
  const items = useWishlist((s) => s.items);
  const remove = useWishlist((s) => s.remove);
  const clear = useWishlist((s) => s.clear);
  const addItem = useCart((s) => s.addItem);
  const compareAdd = useCompare((s) => s.add);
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
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-line bg-raised px-6 py-10 text-center">
        <Heart className="mx-auto h-10 w-10 text-ink-3" aria-hidden />
        <h2 className="mt-3 font-display text-lg font-bold text-ink">
          No saved gadgets yet
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-ink-2">
          Tap the heart on any product to keep it here — we will flag price
          drops while you wait.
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

  function moveToCart(item: SavedProduct, detail: ProductSummary) {
    addItem({
      productId: detail.id,
      slug: detail.slug,
      name: detail.name,
      brand: detail.brand,
      image: detail.images[0]?.url ?? "/icon-192.png",
      condition: detail.condition,
      variantLabel: "Standard",
      variantKey: "base",
      price: detail.price,
      compareAtPrice: detail.compareAtPrice,
      maxStock: detail.stock,
    });
    remove(item.productId);
    toast({
      message: "Added to cart",
      tone: "success",
      action: { label: "View cart", onClick: () => setCartOpen(true) },
    });
  }

  function addCompare(item: SavedProduct, detail: ProductSummary) {
    const added = compareAdd({
      productId: detail.id,
      slug: detail.slug,
      name: detail.name,
      brand: detail.brand,
      image: detail.images[0]?.url ?? "/icon-192.png",
      price: detail.price,
      category: detail.categorySlug,
      condition: detail.condition,
    });
    toast(
      added
        ? { message: "Added to compare", tone: "success" }
        : { message: "Compare is full — remove one first", tone: "error" }
    );
  }

  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-ink-2">
          <span className="tnum font-semibold text-ink">{items.length}</span>{" "}
          {pluralize(items.length, "saved gadget")}
        </p>
        <button
          type="button"
          onClick={clear}
          className="text-sm font-semibold text-ink-3 transition hover:text-ink"
        >
          Clear all
        </button>
      </div>

      <ul className="mt-3 space-y-3">
        {items.map((item) => {
          const detail = bySlug.get(item.slug) ?? null;
          const dropped =
            detail != null && item.priceWhenSaved > detail.price;
          const rose = detail != null && item.priceWhenSaved < detail.price;
          const out = detail != null && detail.stock <= 0;

          return (
            <li
              key={item.productId}
              className="flex gap-3 rounded-2xl border border-line bg-raised p-3"
            >
              <Link
                href={`/product/${item.slug}`}
                className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-sunken"
              >
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[0.68rem] font-bold uppercase tracking-wider text-ink-3">
                      {item.brand}
                    </p>
                    <Link
                      href={`/product/${item.slug}`}
                      className="line-clamp-2 block text-sm font-bold leading-snug text-ink transition hover:text-accent"
                    >
                      {item.name}
                    </Link>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name} from wishlist`}
                    onClick={() => remove(item.productId)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-3 transition hover:bg-sunken hover:text-ink"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {detail ? (
                    <Price
                      price={detail.price}
                      compareAt={detail.compareAtPrice}
                      size="md"
                    />
                  ) : (
                    <Skeleton className="h-6 w-32" />
                  )}
                  {dropped && (
                    <Badge tone="deal">
                      Price dropped −
                      {naira(item.priceWhenSaved - detail!.price)}
                    </Badge>
                  )}
                  {rose && (
                    <span className="text-xs text-ink-3">
                      Was {naira(item.priceWhenSaved)} when saved
                    </span>
                  )}
                  {out && <Badge tone="danger">Sold out</Badge>}
                </div>

                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <Button
                    size="sm"
                    disabled={!detail || detail.stock <= 0}
                    onClick={() => detail && moveToCart(item, detail)}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden />
                    Move to cart
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!detail}
                    onClick={() => detail && addCompare(item, detail)}
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" aria-hidden />
                    Compare
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-xs text-ink-3">
        {naming.wishlistLong} is saved on this device — sign in later to sync
        across devices.
      </p>
    </>
  );
}
