"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus, ShoppingBag } from "lucide-react";
import { Badge, Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { useCart } from "@/lib/store/cart";
import { useUI } from "@/lib/store/ui";
import { naming } from "@/lib/site";
import { naira, percentOff } from "@/lib/utils";
import type { BundleData } from "@/lib/catalogue";

/** Bundle offer card with a one-tap "add all" button. */
export function BundleCard({ bundle }: { bundle: BundleData }) {
  const addItem = useCart((s) => s.addItem);
  const setCartOpen = useUI((s) => s.setCartOpen);
  const toast = useUI((s) => s.toast);

  const available = bundle.products.length > 0 && bundle.products.every((p) => p.stock > 0);
  const off = bundle.compareAtPrice
    ? percentOff(bundle.compareAtPrice, bundle.price)
    : 0;

  function addBundle() {
    if (!available) return;
    for (const product of bundle.products) {
      addItem({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        image: product.images[0]?.url ?? "/icon-192.png",
        condition: product.condition,
        variantLabel: "Standard",
        variantKey: "base",
        price: product.price,
        compareAtPrice: product.compareAtPrice,
        maxStock: product.stock,
      });
    }
    toast({
      message: `${bundle.name} added to ${naming.cart}`,
      tone: "success",
      action: { label: "View cart", onClick: () => setCartOpen(true) },
    });
  }

  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-raised p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-extrabold text-ink">{bundle.name}</h3>
          {bundle.description && (
            <p className="mt-0.5 text-sm leading-relaxed text-ink-2">{bundle.description}</p>
          )}
        </div>
        {off > 0 && <Badge tone="deal">Save {off}%</Badge>}
      </div>

      <ul className="mt-3 flex flex-wrap items-center gap-2">
        {bundle.products.map((p, index) => (
          <li key={p.id} className="flex items-center gap-2">
            {index > 0 && <Plus className="h-3.5 w-3.5 text-ink-3" aria-hidden />}
            <Link
              href={`/product/${p.slug}`}
              className="flex items-center gap-2 rounded-xl border border-line bg-surface p-1.5 pr-2.5 transition hover:border-accent"
            >
              <span className="relative h-11 w-11 overflow-hidden rounded-lg bg-sunken">
                {p.images[0] && (
                  <Image src={p.images[0].url} alt={p.name} fill sizes="44px" className="object-cover" />
                )}
              </span>
              <span className="max-w-[140px]">
                <span className="block truncate text-xs font-bold text-ink">{p.name}</span>
                <span className="tnum block text-[0.68rem] text-ink-3">{naira(p.price)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
        <div>
          <Price price={bundle.price} compareAt={bundle.compareAtPrice} size="lg" />
        </div>
        <Button variant="deal" onClick={addBundle} disabled={!available}>
          <ShoppingBag className="h-4 w-4" aria-hidden />
          {available ? `Add bundle to ${naming.cart}` : "Sold out"}
        </Button>
      </div>
    </article>
  );
}
