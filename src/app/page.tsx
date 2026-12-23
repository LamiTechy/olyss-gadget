import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import {
  AudioRow,
  BestsellersRow,
  BudgetPhonesRow,
  CategorySection,
  FeaturedRow,
  FlashSection,
  IPhonesRow,
  JustDroppedRow,
  NewArrivalsRow,
  SamsungRow,
  SmartwatchesRow,
  UkUsedRow,
  Under300kRow,
} from "@/components/home/sections";
import { CategorySkeleton, RowSkeleton } from "@/components/ui/skeleton";
import { site, naming } from "@/lib/site";
import { whatsappLink } from "@/lib/utils";

const trust = [
  {
    icon: BadgeCheck,
    title: "Clear condition grades",
    body: "Every used device is inspected on a 6-point checklist and graded honestly.",
  },
  {
    icon: ShieldCheck,
    title: "Real warranty",
    body: "Up to 12 months Olyss warranty on new devices, 6 months on refurbished.",
  },
  {
    icon: PackageCheck,
    title: "Delivery across Nigeria",
    body: "Same-day in Lagos before cutoff, nationwide courier in 2–4 days.",
  },
] as const;

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4">
      {/* Hero */}
      <section className="relative mt-4 overflow-hidden rounded-2xl bg-inverse px-6 py-12 text-ink-inverse sm:px-10 sm:py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent/40 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 left-10 h-64 w-64 rounded-full bg-deal/25 blur-3xl"
        />
        <div className="relative max-w-xl">
          <p className="text-sm font-bold uppercase tracking-widest text-accent">
            {site.tagline}
          </p>
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            Gadgets you can trust,
            <br />
            prices you can check.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-inverse/75">
            Brand new, UK used and refurbished phones, tablets, smartwatches and
            audio — inspected in Lagos, backed by warranty, delivered across
            Nigeria.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-accent px-6 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong active:scale-[0.98]"
            >
              Shop all gadgets <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/finder"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/25 px-6 text-sm font-semibold text-ink-inverse transition hover:bg-white/10 active:scale-[0.98]"
            >
              {naming.finder}
            </Link>
            <a
              href={whatsappLink(
                site.contact.whatsapp,
                "Hi Olyss, I'm looking for a gadget."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-success px-5 text-sm font-bold text-ink transition hover:brightness-105 active:scale-[0.98]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>

      <Suspense fallback={<CategorySkeleton />}>
        <CategorySection />
      </Suspense>

      <Suspense fallback={<RowSkeleton withHeader={false} />}>
        <FlashSection />
      </Suspense>

      <Suspense fallback={<RowSkeleton />}>
        <NewArrivalsRow />
      </Suspense>

      <Suspense fallback={<RowSkeleton />}>
        <BestsellersRow />
      </Suspense>

      <Suspense fallback={<RowSkeleton />}>
        <IPhonesRow />
      </Suspense>

      <Suspense fallback={<RowSkeleton />}>
        <SamsungRow />
      </Suspense>

      <Suspense fallback={<RowSkeleton />}>
        <BudgetPhonesRow />
      </Suspense>

      <Suspense fallback={<RowSkeleton />}>
        <UkUsedRow />
      </Suspense>

      <Suspense fallback={<RowSkeleton />}>
        <SmartwatchesRow />
      </Suspense>

      <Suspense fallback={<RowSkeleton />}>
        <AudioRow />
      </Suspense>

      <Suspense fallback={<RowSkeleton />}>
        <Under300kRow />
      </Suspense>

      <Suspense fallback={<RowSkeleton />}>
        <JustDroppedRow />
      </Suspense>

      <Suspense fallback={<RowSkeleton />}>
        <FeaturedRow />
      </Suspense>

      {/* Trust */}
      <section aria-label="Why shop at Olyss" className="mt-8">
        <ul className="grid gap-3 sm:grid-cols-3">
          {trust.map(({ icon: Icon, title, body }) => (
            <li
              key={title}
              className="rounded-2xl border border-line bg-surface p-5"
            >
              <Icon className="h-5 w-5 text-accent" aria-hidden />
              <h3 className="mt-3 font-display text-sm font-bold text-ink">
                {title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-2">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="h-6" />
    </div>
  );
}
