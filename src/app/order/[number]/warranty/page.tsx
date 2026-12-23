import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PrintButton } from "@/components/ui/print-button";
import { VerifyAccess } from "@/components/order/verify-access";
import { lookupOrder, warrantyCardsFor } from "@/lib/order-access";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Warranty card",
  robots: { index: false, follow: false },
};

type Search = Record<string, string | string[] | undefined>;

function pick(sp: Search, key: string): string {
  const v = sp[key];
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function WarrantyPage({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<Search>;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12 pt-4">
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <WarrantyView params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function WarrantyView({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<Search>;
}) {
  await io();
  const { number } = await params;
  const sp = await searchParams;
  const lookup = await lookupOrder(number, pick(sp, "email"));

  if (lookup.state === "not_found") {
    return (
      <div className="mx-auto mt-8 max-w-md rounded-2xl border border-line bg-raised p-6 text-center">
        <p className="font-display text-lg font-bold text-ink">Warranty card not found</p>
        <Link href="/track" className="mt-3 inline-block text-sm font-semibold text-accent hover:underline">
          Track an order
        </Link>
      </div>
    );
  }
  if (lookup.state === "locked") {
    return <VerifyAccess message="Enter the email or phone number used on this order to open its warranty card." />;
  }

  const { order } = lookup;
  const cards = warrantyCardsFor(order);

  return (
    <article className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          href={`/order/${order.number}?email=${encodeURIComponent(lookup.email)}`}
          className="text-sm font-semibold text-accent hover:underline"
        >
          ← Back to order
        </Link>
        {cards.length > 0 && <PrintButton label="Print / Save warranty card" />}
      </div>

      {cards.length === 0 ? (
        <div className="rounded-2xl border border-line bg-raised p-6 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-ink-3" aria-hidden />
          <p className="mt-2 font-display text-lg font-bold text-ink">
            No warranty on this order
          </p>
          <p className="mt-1 text-sm text-ink-2">
            The items in order {order.number} do not carry an Olyss warranty. Some
            accessories and clearance items are sold as-is.
          </p>
        </div>
      ) : (
        cards.map((card) => (
          <section
            key={card.ref}
            className="overflow-hidden rounded-2xl border border-line bg-white text-slate-900 shadow-card break-inside-avoid print:break-inside-avoid print:rounded-none"
          >
            <header className="flex items-center justify-between gap-3 bg-slate-900 px-5 py-3.5 text-white">
              <div>
                <p className="text-lg font-extrabold tracking-tight">
                  OLYSS <span className="text-[0.6rem] font-medium uppercase tracking-[0.3em] text-slate-300">Gadget</span>
                </p>
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-slate-300">
                  Warranty card
                </p>
              </div>
              <ShieldCheck className="h-7 w-7 text-emerald-400" aria-hidden />
            </header>
            <div className="grid gap-3 p-5 text-sm sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Gadget</p>
                <p className="text-lg font-bold text-slate-900">{card.itemName}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Warranty reference</p>
                <p className="font-mono font-bold text-slate-900">{card.ref}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Coverage</p>
                <p className="font-bold text-slate-900">{card.months} months</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Registered to</p>
                <p className="font-semibold text-slate-900">{order.name}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Order</p>
                <p className="font-semibold text-slate-900">{order.number}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Purchased</p>
                <p className="font-semibold text-slate-900">{formatDate(order.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Valid until</p>
                <p className="font-semibold text-slate-900">
                  {card.expiresAt ? formatDate(card.expiresAt) : "—"}
                </p>
              </div>
              <p className="mt-2 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-500 sm:col-span-2">
                Covers manufacturing faults under normal use. Not covered: physical
                damage, liquid damage, unauthorised repairs or tampering. To claim,
                WhatsApp {site.contact.phone} with this reference and your order
                number. See {site.origin}/warranty for full terms.
              </p>
            </div>
          </section>
        ))
      )}
    </article>
  );
}
