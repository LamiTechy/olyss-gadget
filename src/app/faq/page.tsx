import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description:
    "Answers about payment options, authenticity, warranty, trade-ins, delivery and checking a device before paying at Olyss Gadget.",
  alternates: { canonical: "/faq" },
};

const groups: { title: string; items: { q: string; a: string }[] }[] = [
  {
    title: "Payment",
    items: [
      {
        q: "What payment methods do you accept?",
        a: "Paystack for card, bank transfer and USSD, or pay on delivery in selected Lagos areas. All prices are in Naira (₦). We never see or store your card details.",
      },
      {
        q: "Is pay on delivery available everywhere?",
        a: "No. Pay on delivery is only available in selected Lagos delivery areas. At checkout, your delivery option shows whether it is available for your area. Outside Lagos we use Paystack or bank transfer.",
      },
      {
        q: "Can I pay in instalments?",
        a: `Yes, for high-value gadgets. Tap "Request an instalment plan" on the product page and an adviser will call you to agree a 3, 6 or 12-month plan. Approval is manual.`,
      },
      {
        q: "How do promo codes work?",
        a: "Add items to the cart, type the code in the Promo code box and select Apply. The discount is checked on our server and recalculates if you change your cart.",
      },
    ],
  },
  {
    title: "Authenticity and condition",
    items: [
      {
        q: "How do I know the phone is genuine?",
        a: "Every device is checked for IMEI status, account locks and authenticity before listing. The IMEI is written on your receipt and warranty card at purchase. See our Genuine Product Promise for details.",
      },
      {
        q: "What does UK used mean?",
        a: "A pre-owned device sourced from the UK. It is tested on our six-point checklist, unlocked, account-free, and listed with its battery health and 6-month Olyss warranty.",
      },
      {
        q: "Can I check the device before paying?",
        a: "Yes. With pay on delivery you can open the box and check the model, storage, colour and that it switches on before the rider leaves. If something is wrong, do not accept it — message us and we will fix it.",
      },
    ],
  },
  {
    title: "Warranty and returns",
    items: [
      {
        q: "What warranty do I get?",
        a: "12 months on brand new phones, tablets, smartwatches and audio; 6 months on refurbished and UK used phones; 3 months on UK used smartwatches and audio. Warranty length is shown on every product page and on your warranty card.",
      },
      {
        q: "What if my gadget is faulty on arrival?",
        a: "Tell us within 7 days of delivery. If the device is faulty or not as described, we will repair, replace or refund it.",
      },
      {
        q: "How do I make a warranty claim?",
        a: `WhatsApp ${site.contact.phone} with your order number and warranty reference, or bring the device to our store. We diagnose it in 2–5 working days.`,
      },
    ],
  },
  {
    title: "Delivery",
    items: [
      {
        q: "How fast is delivery?",
        a: "Same day in Lagos for orders before cutoff (2:00 PM Mainland, 3:00 PM Island). Other Lagos areas arrive next day. Nationwide courier takes 2–4 working days. Store pickup is usually ready in 2 hours.",
      },
      {
        q: "How much does delivery cost?",
        a: "From ₦2,500 in Lagos to ₦5,500 nationwide. Delivery is free on orders over ₦300,000. Store pickup is free.",
      },
      {
        q: "Can I track my order?",
        a: "Yes. Use the Track Order page with your order number and email or phone. We also email and WhatsApp you at each step.",
      },
    ],
  },
  {
    title: "Trade-ins and accounts",
    items: [
      {
        q: "How does Swap & Upgrade work?",
        a: "Send us your old device details and photos on the Swap & Upgrade page. We reply with an offer within one working day. If you accept, we check the device in store and put the value toward your new gadget.",
      },
      {
        q: "Do I need an account to order?",
        a: "No — guest checkout works. Creating an account keeps your order history, addresses and warranty records together, and syncs your wishlist.",
      },
    ],
  },
];

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: groups.flatMap((group) =>
      group.items.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      }))
    ),
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12">
      <PageHeader
        eyebrow="Help centre"
        title="Frequently asked questions"
        intro="Quick answers about payment, authenticity, warranty, delivery and trade-ins. Still unsure? Message us on WhatsApp — a real person replies."
      />

      <div className="mt-6 space-y-8">
        {groups.map((group) => (
          <section key={group.title} aria-labelledby={`faq-${group.title}`}>
            <h2
              id={`faq-${group.title}`}
              className="font-display text-lg font-bold text-ink"
            >
              {group.title}
            </h2>
            <div className="mt-3 space-y-2">
              {group.items.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-2xl border border-line bg-raised px-4 py-3 open:shadow-card"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-ink">
                    {item.q}
                    <span
                      aria-hidden
                      className="shrink-0 text-lg font-normal leading-none text-accent transition group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-2">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <p className="mt-8 rounded-2xl border border-line bg-raised p-5 text-sm text-ink-2">
        Can&apos;t find your answer? Visit the{" "}
        <Link href="/contact" className="font-semibold text-accent hover:underline">
          contact page
        </Link>{" "}
        or read the{" "}
        <Link href="/warranty" className="font-semibold text-accent hover:underline">
          warranty and returns policy
        </Link>
        .
      </p>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </div>
  );
}
