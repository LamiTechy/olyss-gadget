import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Prose } from "@/components/content/page-header";

export const metadata: Metadata = {
  title: "Genuine product promise",
  description:
    "How Olyss Gadget sources and verifies every phone, tablet, smartwatch and pair of earbuds — plus what brand new, UK used, refurbished and open box mean.",
  alternates: { canonical: "/genuine" },
};

const grades = [
  {
    name: "Brand new",
    badge: "Sealed",
    body: "Factory-sealed stock from authorised distributors. Full manufacturer warranty plus Olyss warranty. Never opened, never used.",
  },
  {
    name: "UK used",
    badge: "Inspected",
    body: "Pre-owned devices sourced from the UK. Tested on our six-point checklist with battery health shown on the product page. Unlocked, account-free, with 6 months Olyss warranty.",
  },
  {
    name: "Refurbished",
    badge: "Restored",
    body: "Faulty parts are replaced by a technician, then the device is retested and graded. Cosmetic wear is listed clearly. 6 months Olyss warranty.",
  },
  {
    name: "Open box",
    badge: "Like new",
    body: "Returned or ex-display stock that has barely been used, with all original accessories. Full warranty on the device, usually at a lower price than sealed.",
  },
];

const checks = [
  "The IMEI matches the model and is not reported lost or stolen.",
  "iCloud, Google and Samsung accounts are signed out and removed.",
  "Network lock status is checked — every used phone is unlocked.",
  "Battery health is read from the device settings and published on the product page.",
  "Screen, body, cameras, Face ID / Touch ID, speakers and charging port are tested.",
  "Serial numbers are checked against the manufacturer where possible.",
];

export default function GenuinePage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12">
      <PageHeader
        eyebrow="Genuine product promise"
        title="Proof it's genuine — before you pay"
        intro="Every gadget we sell is verified in Lagos before it is listed. Here is how we source stock, how we check it, and exactly what each condition grade means."
      />

      <Prose>
        <h2>How we source our stock</h2>
        <p>
          New devices come from authorised distributors and reputable importers we
          have worked with for years. Used and refurbished stock comes from vetted
          suppliers in the UK and from trade-ins we inspect ourselves. If a device
          does not pass our checks, we do not sell it.
        </p>

        <h2>Our six-point inspection</h2>
        <p>Before any used or refurbished unit is listed, we check:</p>
        <ul>
          {checks.map((check) => (
            <li key={check}>{check}</li>
          ))}
        </ul>
        <p>
          The inspection result is shown on every used product page, along with
          battery health and lock status. The IMEI is written on your receipt and
          warranty card at purchase.
        </p>
      </Prose>

      <section aria-labelledby="grades-heading" className="mt-10">
        <h2 id="grades-heading" className="font-display text-xl font-bold text-ink">
          What each condition grade means
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {grades.map((grade) => (
            <div key={grade.name} className="rounded-2xl border border-line bg-raised p-5">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-base font-bold text-ink">{grade.name}</h3>
                <span className="rounded-full bg-chip px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-ink-2">
                  {grade.badge}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{grade.body}</p>
            </div>
          ))}
        </div>
      </section>

      <Prose>
        <h2>If we get it wrong</h2>
        <p>
          What arrives should match what our product page says. If it does not,{" "}
          <Link href="/warranty">tell us within 7 days</Link> and we will repair,
          replace or refund it. That is the whole promise.
        </p>
        <p>
          Want to verify a device before paying?{" "}
          <Link href="/faq">See the FAQ</Link> or ask us on WhatsApp — we are happy
          to share the IMEI check and battery screenshot.
        </p>
      </Prose>
    </div>
  );
}
