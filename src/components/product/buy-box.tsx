"use client";

import { useMemo, useState } from "react";
import {
  GitCompareArrows,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Badge, Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { Stars } from "@/components/ui/stars";
import { StockAlertForm } from "@/components/product/product-forms";
import { useCart } from "@/lib/store/cart";
import { useHydrated } from "@/lib/store/hydrated";
import { useCompare, useWishlist } from "@/lib/store/saved";
import { useUI } from "@/lib/store/ui";
import { FREE_DELIVERY_THRESHOLD, naming, site } from "@/lib/site";
import { cn, conditionLabel, naira, pluralize, whatsappLink } from "@/lib/utils";
import type { ProductCondition, ProductDetail } from "@/lib/catalogue";

type Axis = "storage" | "ram" | "colour";
type Selection = Partial<Record<Axis, string>>;

const conditionTone: Record<ProductCondition, "success" | "warning" | "neutral"> = {
  new: "success",
  uk_used: "warning",
  open_box: "neutral",
  refurbished: "neutral",
};

const axisLabel: Record<Axis, string> = {
  storage: "Storage",
  ram: "RAM",
  colour: "Colour",
};

export function BuyBox({ product }: { product: ProductDetail }) {
  const hydrated = useHydrated();
  const addItem = useCart((s) => s.addItem);
  const setCartOpen = useUI((s) => s.setCartOpen);
  const toast = useUI((s) => s.toast);
  const saved = useWishlist((s) =>
    s.items.some((i) => i.productId === product.id)
  );
  const toggleWish = useWishlist((s) => s.toggle);
  const inCompare = useCompare((s) =>
    s.items.some((i) => i.productId === product.id)
  );
  const compareAdd = useCompare((s) => s.add);
  const compareRemove = useCompare((s) => s.remove);

  const variants = product.variants;

  const axes = useMemo<Axis[]>(() => {
    const present: Axis[] = [];
    if (variants.some((v) => v.storage)) present.push("storage");
    if (variants.some((v) => v.ram)) present.push("ram");
    if (variants.some((v) => v.colour)) present.push("colour");
    return present;
  }, [variants]);

  const axisValues = useMemo(() => {
    const map = {} as Record<Axis, string[]>;
    for (const axis of axes) {
      map[axis] = [
        ...new Set(
          variants
            .map((v) => v[axis])
            .filter((value): value is string => !!value)
        ),
      ];
    }
    return map;
  }, [variants, axes]);

  const [sel, setSel] = useState<Selection>(() => {
    const first = variants[0];
    if (!first) return {};
    const init: Selection = {};
    for (const axis of ["storage", "ram", "colour"] as Axis[]) {
      if (first[axis]) init[axis] = first[axis]!;
    }
    return init;
  });

  const variant =
    variants.find((v) =>
      axes.every((axis) => (v[axis] ?? null) === (sel[axis] ?? null))
    ) ?? null;

  const price = variant?.price ?? product.price;
  const compareAt = variant?.compareAtPrice ?? product.compareAtPrice;
  const stock = variant?.stock ?? product.stock;
  const variantKey = variant?.id ?? "base";
  const variantLabel =
    axes.map((axis) => sel[axis]).filter(Boolean).join(" · ") || "Standard";

  const [qty, setQty] = useState(1);
  const outOfStock = stock <= 0;
  const lowStock = !outOfStock && stock <= product.lowStockAt;
  const isSaved = hydrated && saved;
  const isComparing = hydrated && inCompare;

  function pick(axis: Axis, value: string) {
    setSel((prev) => {
      const next: Selection = { ...prev, [axis]: value };
      const exact = variants.find((v) =>
        axes.every((a) => (v[a] ?? null) === (next[a] ?? null))
      );
      if (exact) return next;
      // No exact match — re-align the other axes to the first compatible variant.
      const fallback = variants.find((v) => v[axis] === value);
      if (!fallback) return next;
      const healed: Selection = { ...next };
      for (const a of axes) healed[a] = fallback[a] ?? next[a];
      return healed;
    });
    setQty(1);
  }

  const isAvailable = (axis: Axis, value: string) =>
    variants.some(
      (v) =>
        v[axis] === value &&
        axes.every((a) => a === axis || (v[a] ?? null) === (sel[a] ?? null))
    );

  function addToCart(openAfter: boolean) {
    if (outOfStock) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      image: product.images[0]?.url ?? "/icon-192.png",
      condition: product.condition,
      variantLabel,
      variantKey,
      price,
      compareAtPrice: compareAt,
      maxStock: stock,
      qty,
    });
    if (openAfter) {
      setCartOpen(true);
      return;
    }
    toast({
      message: `Added to ${naming.cart}`,
      tone: "success",
      action: { label: "View cart", onClick: () => setCartOpen(true) },
    });
  }

  function toggleSave() {
    const added = toggleWish({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      image: product.images[0]?.url ?? "/icon-192.png",
      price,
      compareAtPrice: compareAt,
    });
    toast({
      message: added ? "Saved to wishlist" : "Removed from wishlist",
      tone: added ? "success" : undefined,
    });
  }

  function toggleCompare() {
    if (isComparing) {
      compareRemove(product.id);
      toast({ message: "Removed from compare" });
      return;
    }
    const added = compareAdd({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      image: product.images[0]?.url ?? "/icon-192.png",
      price,
      category: product.categorySlug,
      condition: product.condition,
    });
    toast(
      added
        ? { message: "Added to compare", tone: "success" }
        : { message: "Compare is full — remove one first", tone: "error" }
    );
  }

  const waHref = whatsappLink(
    site.contact.whatsapp,
    `Hi ${site.shortName}! I want to order ${product.name}${
      variantLabel !== "Standard" ? ` (${variantLabel})` : ""
    } — ${naira(price)}. ${site.origin}/product/${product.slug}`
  );

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-raised p-4 shadow-card lg:p-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={conditionTone[product.condition]}>
          {conditionLabel(product.condition)}
        </Badge>
        <Badge tone="neutral">
          {product.warrantyMonths}-month warranty
        </Badge>
        {product.justDropped && <Badge tone="accent">Just dropped</Badge>}
      </div>

      <div>
        <p className="text-[0.68rem] font-bold uppercase tracking-wider text-ink-3">
          {product.brand}
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold leading-tight tracking-tight text-ink">
          {product.name}
        </h1>
        <div className="mt-2 flex items-center gap-2 text-sm text-ink-2">
          {product.reviewCount > 0 ? (
            <>
              <Stars value={product.rating} size="h-3.5 w-3.5" />
              <span className="tnum font-semibold text-ink">
                {product.rating.toFixed(1)}
              </span>
              <span>
                ({product.reviewCount}{" "}
                {pluralize(product.reviewCount, "review")})
              </span>
            </>
          ) : (
            <span className="tnum">{product.soldCount} sold</span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Price price={price} compareAt={compareAt} size="xl" />
        {outOfStock ? (
          <Badge tone="danger">Sold out</Badge>
        ) : lowStock ? (
          <Badge tone="warning">Only {stock} left</Badge>
        ) : (
          <Badge tone="success">In stock</Badge>
        )}
      </div>

      {axes.length > 0 && (
        <div className="flex flex-col gap-3">
          {axes.map((axis) => (
            <div key={axis}>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-3">
                {axisLabel[axis]}
              </p>
              <div className="flex flex-wrap gap-2">
                {axisValues[axis].map((value) => {
                  const available = isAvailable(axis, value);
                  const active = sel[axis] === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={!available}
                      onClick={() => pick(axis, value)}
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-sm font-semibold transition",
                        active
                          ? "border-accent bg-accent-soft text-accent"
                          : available
                            ? "border-line bg-sunken text-ink-2 hover:border-line-strong hover:text-ink"
                            : "border-line bg-sunken text-ink-3 line-through opacity-50"
                      )}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3">
        <span className="text-xs font-bold uppercase tracking-wide text-ink-3">
          Qty
        </span>
        <div className="flex items-center rounded-xl border border-line bg-sunken">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={qty <= 1}
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="grid h-9 w-9 place-items-center rounded-l-xl text-ink-2 transition hover:text-ink disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden />
          </button>
          <span className="tnum w-10 text-center text-sm font-bold text-ink">
            {qty}
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={qty >= stock}
            onClick={() => setQty((q) => Math.min(stock, q + 1))}
            className="grid h-9 w-9 place-items-center rounded-r-xl text-ink-2 transition hover:text-ink disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
        {lowStock && (
          <span className="text-xs font-semibold text-deal-text">
            Only {stock} {pluralize(stock, "unit")} left
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Button
          size="lg"
          className="w-full"
          disabled={outOfStock}
          onClick={() => addToCart(false)}
        >
          {outOfStock ? "Sold out" : `Add to ${naming.cart}`}
        </Button>

        <div className="grid grid-cols-3 gap-2">
          <Button
            variant="deal"
            disabled={outOfStock}
            onClick={() => addToCart(true)}
          >
            {naming.buyNow}
          </Button>
          <Button
            variant="outline"
            aria-pressed={isSaved}
            onClick={toggleSave}
            className={cn(isSaved && "border-deal/40 bg-deal/10 text-deal")}
          >
            <Heart className={cn("h-4 w-4", isSaved && "fill-current")} aria-hidden />
            Save
          </Button>
          <Button
            variant="outline"
            aria-pressed={isComparing}
            onClick={toggleCompare}
            className={cn(isComparing && "border-accent bg-accent-soft text-accent")}
          >
            <GitCompareArrows className="h-4 w-4" aria-hidden />
            Compare
          </Button>
        </div>

        <Button
          variant="secondary"
          onClick={() => window.open(waHref, "_blank", "noopener,noreferrer")}
        >
          <MessageCircle className="h-4 w-4" aria-hidden />
          {naming.orderOnWhatsApp}
        </Button>

        {outOfStock && <StockAlertForm productId={product.id} />}
      </div>

      <ul className="flex flex-col gap-1.5 rounded-xl bg-sunken px-3 py-2.5 text-xs text-ink-2">
        <li className="flex items-start gap-2">
          <ShieldCheck
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
            aria-hidden
          />
          Inspected &amp; certified — 6-point check on every unit
        </li>
        <li className="flex items-start gap-2">
          <Truck
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
            aria-hidden
          />
          Free delivery over {naira(FREE_DELIVERY_THRESHOLD)} · same-day in Lagos
        </li>
      </ul>
    </div>
  );
}
