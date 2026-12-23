"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import { CartLines } from "@/components/cart/cart-lines";
import { FreeDeliveryBar } from "@/components/cart/cart-sheet";
import { PromoBox } from "@/components/cart/promo-box";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCart,
  cartCount,
  cartSavings,
  cartSubtotal,
} from "@/lib/store/cart";
import { useHydrated } from "@/lib/store/hydrated";
import { naming, site } from "@/lib/site";
import { naira, whatsappLink } from "@/lib/utils";

export function CartView() {
  const hydrated = useHydrated();
  const router = useRouter();
  const items = useCart((s) => s.items);
  const promoDiscount = useCart((s) => s.promoDiscount);
  const subtotal = cartSubtotal(items);
  const savings = cartSavings(items);
  const count = cartCount(items);
  const total = Math.max(0, subtotal - promoDiscount);

  if (!hydrated) {
    return (
      <div aria-hidden className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3 rounded-2xl border border-line bg-raised p-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-line bg-raised px-6 py-12 text-center">
        <h2 className="font-display text-lg font-bold text-ink">Your cart is empty</h2>
        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-ink-2">
          Browse genuine phones, tablets, smartwatches and audio — then come back
          here to check out in a few taps.
        </p>
        <Link
          href="/shop"
          className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong"
        >
          Browse gadgets <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    );
  }

  const waMessage = [
    `Hi ${site.shortName}! I'd like to order:`,
    ...items.map(
      (i) => `• ${i.name} (${i.variantLabel}) × ${i.qty} — ${naira(i.price * i.qty)}`
    ),
    `Total: ${naira(total)}`,
  ].join("\n");

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section aria-label="Cart items" className="overflow-hidden rounded-2xl border border-line bg-raised">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-display text-base font-bold text-ink">
            {count} {count === 1 ? "item" : "items"}
          </h2>
          <Link href="/shop" className="text-sm font-semibold text-accent hover:underline">
            Keep shopping
          </Link>
        </div>
        <CartLines editable allowVariantEdit />
      </section>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <div className="space-y-4 rounded-2xl border border-line bg-raised p-4">
          <FreeDeliveryBar />
          <div className="space-y-1.5 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-ink-2">Subtotal</span>
              <span className="tnum font-semibold text-ink">{naira(subtotal)}</span>
            </div>
            {promoDiscount > 0 && (
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-ink-2">Promo discount</span>
                <span className="tnum font-semibold text-success">
                  − {naira(promoDiscount)}
                </span>
              </div>
            )}
            {savings > 0 && (
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-ink-2">You save</span>
                <span className="tnum font-semibold text-deal-text">
                  {naira(savings)}
                </span>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2">
              <span className="font-semibold text-ink">Total</span>
              <span className="tnum font-display text-lg font-extrabold text-ink">
                {naira(total)}
              </span>
            </div>
            <p className="text-xs text-ink-3">Delivery is calculated at checkout.</p>
          </div>

          <PromoBox subtotal={subtotal} />

          <Button
            size="lg"
            className="w-full"
            onClick={() => router.push("/checkout")}
          >
            Checkout · {naira(total)}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>

          <a
            href={whatsappLink(site.contact.whatsapp, waMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line-strong text-sm font-semibold text-ink transition hover:bg-sunken"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            {naming.orderOnWhatsApp}
          </a>
        </div>

        <ul className="space-y-1.5 rounded-2xl border border-line bg-surface p-4 text-xs text-ink-2">
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
            Genuine product guarantee and clear condition grades on every item.
          </li>
          <li className="flex items-start gap-2">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
            Same-day delivery in Lagos before cutoff · nationwide in 2–4 days.
          </li>
        </ul>
      </aside>
    </div>
  );
}
