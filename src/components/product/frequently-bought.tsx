"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/store/cart";
import { useUI } from "@/lib/store/ui";
import { naming } from "@/lib/site";
import { conditionLabel, naira } from "@/lib/utils";
import type { ProductCardData } from "@/lib/catalogue";

export type BundleItem = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  image: string;
  condition: string;
  price: number;
  compareAtPrice: number | null;
  maxStock: number;
  variantKey: string;
  variantLabel: string;
};

export function FrequentlyBought({
  product,
  partner,
}: {
  product: ProductCardData;
  partner: BundleItem;
}) {
  const addItem = useCart((s) => s.addItem);
  const setCartOpen = useUI((s) => s.setCartOpen);
  const toast = useUI((s) => s.toast);

  const main: BundleItem = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    image: product.images[0]?.url ?? "/icon-192.png",
    condition: product.condition,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    maxStock: product.stock,
    variantKey: "base",
    variantLabel: "Standard",
  };

  const total = main.price + partner.price;
  const wasTotal =
    (main.compareAtPrice ?? main.price) + (partner.compareAtPrice ?? partner.price);
  const canAddBoth =
    main.maxStock > 0 && partner.maxStock > 0;

  function addOne(item: BundleItem) {
    addItem({
      productId: item.id,
      slug: item.slug,
      name: item.name,
      brand: item.brand,
      image: item.image,
      condition: item.condition,
      variantLabel: item.variantLabel,
      variantKey: item.variantKey,
      price: item.price,
      compareAtPrice: item.compareAtPrice,
      maxStock: item.maxStock,
    });
  }

  function addAll() {
    if (!canAddBoth) return;
    addOne(main);
    addOne(partner);
    toast({
      message: `Both added to ${naming.cart}`,
      tone: "success",
      action: { label: "View cart", onClick: () => setCartOpen(true) },
    });
  }

  return (
    <section
      aria-labelledby="fbt-heading"
      className="mt-10 rounded-2xl border border-line bg-raised p-4 sm:p-5"
    >
      <h2 id="fbt-heading" className="font-display text-xl font-bold text-ink">
        Frequently bought together
      </h2>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <BundleThumb item={main} />
          <Plus className="h-4 w-4 shrink-0 text-ink-3" aria-hidden />
          <BundleThumb item={partner} href={`/product/${partner.slug}`} />
        </div>

        <div className="sm:text-right">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-3">
            Bundle total
          </p>
          <p className="tnum font-display text-xl font-extrabold text-ink">
            {naira(total)}
          </p>
          {wasTotal > total && (
            <p className="text-xs text-ink-3">
              Worth <span className="line-through">{naira(wasTotal)}</span>
            </p>
          )}
        </div>

        <Button
          variant="deal"
          size="lg"
          onClick={addAll}
          disabled={!canAddBoth}
          className="shrink-0"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden />
          {canAddBoth ? "Add both to cart" : "One item is sold out"}
        </Button>
      </div>
      <p className="mt-3 text-xs text-ink-3">
        Customers who bought {product.name} often pair it with a{" "}
        <Link
          href={`/product/${partner.slug}`}
          className="font-semibold text-accent hover:underline"
        >
          {partner.name}
        </Link>
        .
      </p>
    </section>
  );
}

function BundleThumb({
  item,
  href,
}: {
  item: BundleItem;
  href?: string;
}) {
  const body = (
    <>
      <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sunken">
        <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold text-ink">{item.name}</span>
        <span className="block text-xs text-ink-2">
          {conditionLabel(item.condition)} · {naira(item.price)}
        </span>
        {item.maxStock <= 0 && (
          <span className="block text-xs font-semibold text-danger">Sold out</span>
        )}
      </span>
    </>
  );

  return href ? (
    <Link href={href} className="flex min-w-0 flex-1 items-center gap-2.5 hover:opacity-90">
      {body}
    </Link>
  ) : (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">{body}</div>
  );
}
