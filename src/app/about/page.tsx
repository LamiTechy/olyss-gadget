import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, HandCoins, HeartHandshake, MapPin, ShieldCheck } from "lucide-react";
import { PageHeader, Prose } from "@/components/content/page-header";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About Olyss Gadget",
  description:
    "Olyss Gadget is a Lagos gadget store selling genuine phones, tablets, smartwatches and audio — brand new, UK used and refurbished — with honest condition grades and nationwide delivery.",
  alternates: { canonical: "/about" },
};

const values = [
  {
    icon: BadgeCheck,
    title: "Genuine only",
    body: "Every device is checked for authenticity, IMEI status and account locks before it reaches the shelf.",
  },
  {
    icon: HandCoins,
    title: "Fair, clear prices",
    body: "One honest price in Naira. Sale prices always show the old price so you can judge the deal yourself.",
  },
  {
    icon: ShieldCheck,
    title: "Real warranty",
    body: "Up to 12 months on new gadgets and 6 months on refurbished — written on your invoice and warranty card.",
  },
  {
    icon: HeartHandshake,
    title: "People you can call",
    body: "Order online or on WhatsApp. A real person in Lagos answers and follows your order to your door.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12">
      <PageHeader
        eyebrow="About us"
        title="We sell gadgets the way we'd want to buy them"
        intro="Olyss Gadget is an independent mobile gadget store in Victoria Island, Lagos. We sell phones first — plus tablets, smartwatches, and earbuds and headphones — to customers across Nigeria."
      />

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {values.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-2xl border border-line bg-raised p-5">
            <Icon className="h-5 w-5 text-accent" aria-hidden />
            <h2 className="mt-2.5 font-display text-base font-bold text-ink">{title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">{body}</p>
          </div>
        ))}
      </div>

      <Prose>
        <h2>Our story</h2>
        <p>
          We started Olyss Gadget because buying a phone in Nigeria shouldn&apos;t
          feel like a gamble. Too many people pay flagship money for a used phone
          and only find out later that the battery is tired, the screen was swapped,
          or the iCloud account still belongs to someone else.
        </p>
        <p>
          So we built a store around three things buyers told us they wanted: the
          right product, a price they can trust, and proof the device is genuine.
          Every used phone we sell is inspected on a six-point checklist, graded
          honestly, and listed with its battery health.
        </p>

        <h2>What we sell — and what we don&apos;t</h2>
        <p>
          We are a mobile gadget store, not a general electronics shop. Our
          categories are <Link href="/shop?category=phones">phones</Link>,{" "}
          <Link href="/shop?category=tablets">tablets and iPads</Link>,{" "}
          <Link href="/shop?category=smartwatches">smartwatches and fitness bands</Link>,
          and <Link href="/shop?category=audio">earbuds and headphones</Link>. That
          focus keeps our range current and our advice useful.
        </p>

        <h2>Where we are</h2>
        <p>
          Our store is at {site.contact.address}. You can walk in, check the device
          yourself, and pay on the spot — or order online with delivery across
          Nigeria. Lagos orders can arrive the same day.
        </p>

        <h2>Our promise</h2>
        <p>
          If what arrives is not what we described, we make it right. Read our{" "}
          <Link href="/genuine">genuine product promise</Link> and{" "}
          <Link href="/warranty">warranty and returns policy</Link> to see exactly
          how that works.
        </p>
      </Prose>

      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-raised p-5">
        <MapPin className="h-5 w-5 shrink-0 text-accent" aria-hidden />
        <p className="min-w-0 flex-1 text-sm text-ink-2">
          <strong className="text-ink">Visit us:</strong> {site.contact.address},{" "}
          {site.contact.addressLine2}
        </p>
        <a
          href={whatsappLink(site.contact.whatsapp, `Hi ${site.shortName}, I have a question.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center rounded-xl bg-success-soft px-4 text-sm font-semibold text-success transition hover:brightness-95"
        >
          Chat on WhatsApp
        </a>
      </div>
    </div>
  );
}
