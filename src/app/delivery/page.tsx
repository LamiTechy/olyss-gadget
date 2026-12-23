import type { Metadata } from "next";
import Link from "next/link";
import { Truck } from "lucide-react";
import { PageHeader, Prose } from "@/components/content/page-header";
import { FREE_DELIVERY_THRESHOLD, deliveryZones, site } from "@/lib/site";
import { naira } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Delivery across Nigeria",
  description:
    "Olyss Gadget delivery zones, fees and timelines — same-day in Lagos, next-day Lagos areas, nationwide courier in 2–4 days and free store pickup.",
  alternates: { canonical: "/delivery" },
};

export default function DeliveryPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12">
      <PageHeader
        eyebrow="Delivery"
        title="From our Lagos store to your door"
        intro="We deliver across Nigeria from Victoria Island. Lagos orders can arrive the same day; other states normally arrive in 2–4 days. Orders over ₦300,000 get free delivery."
      />

      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-raised">
        <div className="flex items-center gap-2 border-b border-line bg-sunken px-4 py-2.5">
          <Truck className="h-4 w-4 text-accent" aria-hidden />
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-2">
            Zones, fees and timelines
          </h2>
        </div>
        <ul className="divide-y divide-line">
          {deliveryZones.map((zone) => (
            <li key={zone.id} className="flex items-start justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{zone.name}</p>
                <p className="text-xs text-ink-3">
                  {zone.eta}
                  {zone.cutoff ? ` · order before ${zone.cutoff}` : ""}
                  {zone.cod ? " · pay on delivery available" : ""}
                </p>
              </div>
              <span className="tnum shrink-0 text-sm font-bold text-ink">
                {zone.fee === 0 ? "Free" : naira(zone.fee)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <Prose>
        <h2>Free delivery</h2>
        <p>
          Delivery is free on orders of {naira(FREE_DELIVERY_THRESHOLD)} and above,
          after any promo discount. Your cart shows a progress bar toward free delivery.
        </p>

        <h2>Same-day in Lagos</h2>
        <p>
          Order before the cutoff shown above (2:00 PM for the Mainland, 3:00 PM for
          the Island) and our rider can deliver the same day. Orders placed later go
          out the next working day.
        </p>

        <h2>Nationwide courier</h2>
        <p>
          We send outside Lagos with tracked courier partners. You get a tracking
          update by email and WhatsApp, and you can check your status on the{" "}
          <Link href="/track">Track Order page</Link>. Delivery takes 2–4 working
          days depending on your state.
        </p>

        <h2>Pay on delivery</h2>
        <p>
          Available in selected Lagos areas only. Choose it at checkout if your
          delivery zone shows it. Have the exact amount ready — our riders carry
          limited change.
        </p>

        <h2>Store pickup</h2>
        <p>
          Choose &ldquo;Store pickup&rdquo; at checkout and collect free from{" "}
          {site.contact.address}. Orders are usually ready within 2 hours during
          opening hours, and we will message you when it is ready.
        </p>

        <h2>Checking your device on delivery</h2>
        <p>
          You can open the box and check the device before the rider leaves. Check
          the model, storage, colour, screen and that it powers on. If something is
          wrong, do not accept it — message us and we will fix it.
        </p>
      </Prose>
    </div>
  );
}
