import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";
import { naming } from "@/lib/site";

export const metadata: Metadata = {
  title: naming.cart,
  description:
    "Your Olyss Gadget cart — check your gadgets, apply a promo code and check out in a few taps.",
  alternates: { canonical: "/cart" },
};

export default function CartPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12">
      <header className="mt-4">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          Your cart
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-2">
          Check your gadgets, change options, add a promo code and head to
          checkout.
        </p>
      </header>
      <CartView />
    </div>
  );
}
