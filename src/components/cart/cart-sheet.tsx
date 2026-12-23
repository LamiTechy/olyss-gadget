"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Truck } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { CartLines } from "@/components/cart/cart-lines";
import {
  useCart,
  cartCount,
  cartSubtotal,
  cartSavings,
} from "@/lib/store/cart";
import { useUI } from "@/lib/store/ui";
import { naira, cn } from "@/lib/utils";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/site";
import { ClientOnly } from "@/lib/store/hydrated";

export function CartSheet() {
  const open = useUI((s) => s.cartOpen);
  const setOpen = useUI((s) => s.setCartOpen);

  return (
    <Sheet
      open={open}
      onClose={() => setOpen(false)}
      title="Your cart"
      description={<CartSummaryLine />}
      footer={<CartFooter onNavigate={() => setOpen(false)} />}
    >
      <CartLines onNavigate={() => setOpen(false)} />
    </Sheet>
  );
}

function CartSummaryLine() {
  const items = useCart((s) => s.items);
  const count = cartCount(items);
  return (
    <span className="tnum">
      {count === 0 ? "Nothing here yet" : `${count} item${count > 1 ? "s" : ""}`}
    </span>
  );
}

export function FreeDeliveryBar({ className }: { className?: string }) {
  const items = useCart((s) => s.items);
  const subtotal = cartSubtotal(items);
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);
  const reached = remaining === 0;

  return (
    <div className={cn("rounded-xl border border-line bg-surface p-3", className)}>
      <div className="flex items-center gap-2 text-xs font-semibold">
        <Truck className="h-4 w-4 shrink-0 text-accent" aria-hidden />
        {reached ? (
          <span className="text-success">Free delivery unlocked</span>
        ) : (
          <span className="text-ink-2">
            Add <span className="tnum font-bold text-ink">{naira(remaining)}</span>{" "}
            for free delivery
          </span>
        )}
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken"
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Free delivery progress"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500 ease-out",
            reached ? "bg-success" : "bg-accent"
          )}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

export function CartFooter({ onNavigate }: { onNavigate?: () => void }) {
  const items = useCart((s) => s.items);
  const promoDiscount = useCart((s) => s.promoDiscount);
  const setOpen = useUI((s) => s.setCartOpen);
  const router = useRouter();
  const subtotal = cartSubtotal(items);
  const savings = cartSavings(items);
  const total = Math.max(0, subtotal - promoDiscount);
  const empty = items.length === 0;

  return (
    <ClientOnly>
      <div className="space-y-3">
        <FreeDeliveryBar />
        <div className="space-y-1.5 text-sm">
          <Row label="Subtotal" value={naira(subtotal)} />
          {promoDiscount > 0 && (
            <Row
              label="Promo discount"
              value={`− ${naira(promoDiscount)}`}
              tone="success"
            />
          )}
          {savings > 0 && (
            <Row label="You saved" value={naira(savings)} tone="deal" />
          )}
          <div className="border-t border-line pt-1.5">
            <Row
              label="Total"
              value={naira(total)}
              bold
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Link
            href="/cart"
            onClick={() => {
              onNavigate?.();
              setOpen(false);
            }}
            className="inline-flex h-12 flex-1 items-center justify-center rounded-xl border border-line-strong text-sm font-semibold text-ink transition hover:bg-sunken"
          >
            View cart
          </Link>
          <button
            type="button"
            disabled={empty}
            onClick={() => {
              setOpen(false);
              router.push("/checkout");
            }}
            className="inline-flex h-12 flex-[1.6] items-center justify-center rounded-xl bg-accent text-sm font-bold text-accent-contrast transition hover:bg-accent-strong disabled:opacity-50"
          >
            Checkout · {naira(total)}
          </button>
        </div>
      </div>
    </ClientOnly>
  );
}

export function Row({
  label,
  value,
  bold,
  tone,
}: {
  label: string;
  value: string;
  bold?: boolean;
  tone?: "deal" | "success";
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className={cn("text-ink-2", bold && "font-semibold text-ink")}>
        {label}
      </span>
      <span
        className={cn(
          "tnum font-semibold",
          bold && "font-display text-base font-extrabold text-ink",
          tone === "deal" && "text-deal-text",
          tone === "success" && "text-success"
        )}
      >
        {value}
      </span>
    </div>
  );
}
