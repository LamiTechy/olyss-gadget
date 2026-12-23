import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Prose } from "@/components/content/page-header";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Warranty and returns",
  description:
    "Olyss Gadget warranty terms — coverage by category, how to make a claim, returns and refunds within 7 days.",
  alternates: { canonical: "/warranty" },
};

const durations = [
  { category: "Brand new phones and tablets", duration: "12 months", cover: "Manufacturer faults, verified by our technicians" },
  { category: "Brand new smartwatches and audio", duration: "12 months", cover: "Manufacturing faults" },
  { category: "Refurbished and UK used phones", duration: "6 months", cover: "Hardware faults excluding new physical or liquid damage" },
  { category: "UK used smartwatches and audio", duration: "3 months", cover: "Battery and charging faults" },
  { category: "Open box", duration: "Same as new", cover: "Full device warranty from the order date" },
  { category: "Clearance / as-is items", duration: "No warranty", cover: "Marked clearly before you buy" },
];

export default function WarrantyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12">
      <PageHeader
        eyebrow="Warranty & returns"
        title="Clear terms. Real cover."
        intro="Every gadget shows its warranty length on the product page, your invoice and your warranty card. Here is what is covered, how long it lasts, and how to make a claim."
      />

      <section aria-labelledby="durations-heading" className="mt-6 overflow-hidden rounded-2xl border border-line bg-raised">
        <h2 id="durations-heading" className="border-b border-line bg-sunken px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-ink-2">
          Warranty by category
        </h2>
        <ul className="divide-y divide-line">
          {durations.map((row) => (
            <li key={row.category} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{row.category}</p>
                <p className="text-xs text-ink-3">{row.cover}</p>
              </div>
              <span className="tnum shrink-0 text-sm font-bold text-accent">{row.duration}</span>
            </li>
          ))}
        </ul>
      </section>

      <Prose>
        <h2>What is covered</h2>
        <ul>
          <li>Manufacturing or hardware faults that appear during normal use.</li>
          <li>Battery faults (for example, a battery that drops drastically below its listed health).</li>
          <li>Charging, speaker, camera, display or biometric faults not caused by damage.</li>
        </ul>

        <h2>What is not covered</h2>
        <ul>
          <li>Physical damage: cracked screens, dents or crushed frames.</li>
          <li>Liquid damage, including corrosion found inside the device.</li>
          <li>Repairs or modifications done by anyone other than Olyss Gadget.</li>
          <li>Normal battery wear over time, or software problems caused by third-party apps.</li>
        </ul>

        <h2>Returns within 7 days</h2>
        <p>
          If your gadget is faulty or not as described, tell us within 7 days of
          delivery. We will repair it, replace it, or refund you. Refunds go back to
          your original payment method — Paystack refunds usually arrive in 3–7
          working days.
        </p>
        <p>
          For hygiene reasons, earbuds can only be returned if they are faulty or
          unopened.
        </p>

        <h2>How to make a claim</h2>
        <ol>
          <li>
            Message us on{" "}
            <a href={whatsappLink(site.contact.whatsapp, `Hi ${site.shortName}, I'd like to make a warranty claim.`)} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>{" "}
            or call {site.contact.phone}, quoting your order number and warranty reference.
          </li>
          <li>Describe the fault and send a short video or photos if you can.</li>
          <li>
            Bring the device to our store or send it back with the warranty card.
            We diagnose it within 2–5 working days.
          </li>
          <li>
            If the claim is valid we repair or replace it. If it cannot be fixed, we
            offer a replacement or a refund of the item price.
          </li>
        </ol>
        <p>
          Your warranty card is available from your{" "}
          <Link href="/track">order page</Link>. Keep your invoice and card safe.
        </p>
      </Prose>
    </div>
  );
}
