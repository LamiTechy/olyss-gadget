import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Banknote, Repeat, ShieldCheck } from "lucide-react";
import { SwapForm } from "@/components/swap/swap-form";
import { naming, site } from "@/lib/site";
import { whatsappLink } from "@/lib/utils";

export const metadata: Metadata = {
  title: naming.swap,
  description:
    "Trade in your old phone, tablet or smartwatch at Olyss Gadget and put the value toward a new one. Send photos, get an offer within one working day.",
  alternates: { canonical: "/swap" },
};

const steps = [
  {
    icon: Repeat,
    title: "1. Tell us about your device",
    body: "Fill in the form with the model, storage, condition and a few photos.",
  },
  {
    icon: Banknote,
    title: "2. Get an offer",
    body: "We review your request and reply on WhatsApp or phone with a quote within one working day.",
  },
  {
    icon: BadgeCheck,
    title: "3. Bring it in or send it",
    body: "We check the IMEI, battery and account locks in store, then the offer goes toward your new gadget.",
  },
];

export default function SwapPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-12">
      <header className="relative mt-4 overflow-hidden rounded-2xl bg-inverse px-6 py-9 text-ink-inverse sm:px-10 sm:py-11">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-accent/40 blur-3xl"
        />
        <div className="relative max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            {naming.swap}
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Your old gadget is worth something. Put it toward the next one.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-inverse/75">
            Trade in any phone, tablet or smartwatch — iPhone, Samsung, Pixel,
            Tecno and more. We quote fairly, check everything in front of you, and
            you pay only the difference.
          </p>
        </div>
      </header>

      <section aria-label="How Swap and Upgrade works" className="mt-8 grid gap-3 sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-2xl border border-line bg-raised p-4">
            <Icon className="h-5 w-5 text-accent" aria-hidden />
            <h2 className="mt-2 font-display text-sm font-bold text-ink">{title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">{body}</p>
          </div>
        ))}
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <SwapForm />

        <aside className="h-fit space-y-4 rounded-2xl border border-line bg-raised p-5">
          <h2 className="font-display text-base font-bold text-ink">
            What we need to quote
          </h2>
          <ul className="space-y-2 text-sm leading-relaxed text-ink-2">
            <li className="flex gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
              Exact model and storage (e.g. iPhone 13 Pro, 256GB).
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
              Honest condition — screen cracks, dents and battery health.
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
              iCloud or Google account signed out, and network unlocked.
            </li>
          </ul>
          <p className="text-xs leading-relaxed text-ink-3">
            Prefer to chat first?{" "}
            <a
              href={whatsappLink(
                site.contact.whatsapp,
                `Hi ${site.shortName}, I'd like a ${naming.swap} quote for my device.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-accent hover:underline"
            >
              Message us on WhatsApp
            </a>{" "}
            or{" "}
            <Link href="/shop" className="font-semibold text-accent hover:underline">
              browse gadgets
            </Link>{" "}
            you could upgrade to.
          </p>
        </aside>
      </div>
    </div>
  );
}
