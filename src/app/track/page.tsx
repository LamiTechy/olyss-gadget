import type { Metadata } from "next";
import Link from "next/link";
import { TrackForm } from "@/components/order/track-form";
import { OrderStatusSteps } from "@/components/order/order-status-steps";
import { naming, site } from "@/lib/site";
import { whatsappLink } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Track Order",
  description:
    "Track your Olyss Gadget order — see delivery status, download your invoice and warranty card.",
  alternates: { canonical: "/track" },
};

export default function TrackPage() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-12 pt-4">
      <header>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          Track Order
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-2">
          Enter your order number and the email or phone you used at checkout.
        </p>
      </header>

      <TrackForm />

      <section className="mt-6">
        <h2 className="font-display text-base font-bold text-ink">
          How tracking works
        </h2>
        <div className="mt-3">
          <OrderStatusSteps status="packed" />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-ink-3">
          Orders move from confirmed to packed, then out for delivery, then
          delivered. We also email and WhatsApp you at each step.
        </p>
      </section>

      <div className="mt-6 rounded-2xl border border-line bg-raised p-4 text-sm text-ink-2">
        <p className="font-semibold text-ink">Lost your order number?</p>
        <p className="mt-1 text-sm">
          Check your confirmation email, or{" "}
          <a
            href={whatsappLink(
              site.contact.whatsapp,
              `Hi ${site.shortName}, I'd like help tracking my order.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-accent hover:underline"
          >
            message us on WhatsApp
          </a>{" "}
          with the name and phone number you ordered with.
        </p>
        <p className="mt-2 text-xs text-ink-3">
          Have an account? Sign in to see your full order history and{" "}
          <Link href="/wishlist" className="font-semibold text-accent hover:underline">
            {naming.wishlistLong}
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
