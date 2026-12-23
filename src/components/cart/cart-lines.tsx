"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, SlidersHorizontal, Trash2, ShoppingBag } from "lucide-react";
import { useCart, type CartItem } from "@/lib/store/cart";
import { conditionLabel, naira } from "@/lib/utils";
import { ClientOnly } from "@/lib/store/hydrated";

type VariantOption = {
  id: string;
  variantKey: string;
  label: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
};

export function CartLines({
  onNavigate,
  editable = true,
  allowVariantEdit = false,
}: {
  onNavigate?: () => void;
  editable?: boolean;
  allowVariantEdit?: boolean;
}) {
  const items = useCart((s) => s.items);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.removeItem);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-sunken text-ink-3">
          <ShoppingBag className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <p className="font-display font-bold text-ink">Your cart is empty</p>
          <p className="mt-1 text-sm text-ink-2">
            Add a gadget and it will show up here.
          </p>
        </div>
        <Link
          href="/shop"
          onClick={onNavigate}
          className="mt-1 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast"
        >
          Browse gadgets
        </Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line">
      {items.map((item) => (
        <CartLine
          key={item.key}
          item={item}
          onQty={(qty) => setQty(item.key, qty)}
          onRemove={() => remove(item.key)}
          editable={editable}
          allowVariantEdit={allowVariantEdit}
          onNavigate={onNavigate}
        />
      ))}
    </ul>
  );
}

function CartLine({
  item,
  onQty,
  onRemove,
  editable,
  allowVariantEdit,
  onNavigate,
}: {
  item: CartItem;
  onQty: (qty: number) => void;
  onRemove: () => void;
  editable: boolean;
  allowVariantEdit?: boolean;
  onNavigate?: () => void;
}) {
  const lineTotal = item.price * item.qty;
  const atMax = item.qty >= item.maxStock;
  const changeVariant = useCart((s) => s.changeVariant);
  const [options, setOptions] = useState<VariantOption[] | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [editing, setEditing] = useState(false);

  async function openVariantEditor() {
    if (options) {
      setEditing((v) => !v);
      return;
    }
    setLoadingOptions(true);
    try {
      const res = await fetch(`/api/variants?productId=${encodeURIComponent(item.productId)}`);
      const data = (await res.json()) as { items?: VariantOption[] };
      setOptions(data.items ?? []);
      setEditing(true);
    } catch {
      setOptions([]);
    } finally {
      setLoadingOptions(false);
    }
  }

  return (
    <li className="flex gap-3 p-4">
      <Link
        href={`/product/${item.slug}`}
        onClick={onNavigate}
        className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-sunken"
      >
        <Image
          src={item.image}
          alt={item.name}
          fill
          sizes="80px"
          className="object-contain p-1.5"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-ink-3">
              {item.brand}
            </p>
            <Link
              href={`/product/${item.slug}`}
              onClick={onNavigate}
              className="line-clamp-2 text-sm font-semibold leading-snug text-ink hover:text-accent"
            >
              {item.name}
            </Link>
            <p className="mt-0.5 text-xs text-ink-2">
              {item.variantLabel} · {conditionLabel(item.condition)}
            </p>
            {allowVariantEdit && (
              <button
                type="button"
                onClick={openVariantEditor}
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                <SlidersHorizontal className="h-3 w-3" aria-hidden />
                {loadingOptions
                  ? "Loading options…"
                  : editing
                    ? "Close options"
                    : "Change option"}
              </button>
            )}
          </div>
          <ClientOnly>
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove ${item.name} from cart`}
              className="rounded-lg p-1.5 text-ink-3 transition hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </ClientOnly>
        </div>

        {allowVariantEdit && editing && (
          <div className="mt-2">
            {options && options.length > 1 ? (
              <label className="block">
                <span className="sr-only">Choose option for {item.name}</span>
                <select
                  value={item.variantKey}
                  onChange={(e) => {
                    const next = options.find((o) => o.variantKey === e.target.value);
                    if (!next) return;
                    changeVariant(item.key, {
                      variantKey: next.variantKey,
                      variantLabel: next.label,
                      price: next.price,
                      compareAtPrice: next.compareAtPrice,
                      maxStock: next.stock,
                    });
                    setEditing(false);
                  }}
                  className="h-9 w-full rounded-lg border border-line bg-raised px-2.5 text-xs font-semibold text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
                >
                  {options.map((o) => (
                    <option key={o.id} value={o.variantKey} disabled={o.stock <= 0}>
                      {o.label} — {naira(o.price)}
                      {o.stock <= 0 ? " (sold out)" : o.stock <= 3 ? ` (only ${o.stock} left)` : ""}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="text-xs text-ink-3">
                {options ? "This gadget has one standard option." : ""}
              </p>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <ClientOnly>
            {editable ? (
              <div className="inline-flex items-center rounded-lg border border-line bg-surface">
                <button
                  type="button"
                  onClick={() => onQty(item.qty - 1)}
                  aria-label="Decrease quantity"
                  className="grid h-8 w-8 place-items-center text-ink-2 transition hover:text-ink disabled:opacity-40"
                  disabled={item.qty <= 1}
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden />
                </button>
                <span className="tnum w-7 text-center text-sm font-bold text-ink">
                  {item.qty}
                </span>
                <button
                  type="button"
                  onClick={() => onQty(item.qty + 1)}
                  aria-label="Increase quantity"
                  disabled={atMax}
                  className="grid h-8 w-8 place-items-center text-ink-2 transition hover:text-ink disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            ) : (
              <span className="tnum text-xs text-ink-2">Qty {item.qty}</span>
            )}
            {atMax && editable && (
              <span className="text-[0.68rem] font-semibold text-deal-text">
                Only {item.maxStock} left
              </span>
            )}
          </ClientOnly>

          <span className="tnum text-sm font-bold text-ink">
            {naira(lineTotal)}
          </span>
        </div>
      </div>
    </li>
  );
}
