import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { Skeleton } from "@/components/ui/skeleton";
import { PrintButton } from "@/components/ui/print-button";
import { VerifyAccess } from "@/components/order/verify-access";
import { lookupOrder } from "@/lib/order-access";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/orders";
import { site } from "@/lib/site";
import { conditionLabel, naira } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Invoice",
  robots: { index: false, follow: false },
};

type Search = Record<string, string | string[] | undefined>;

function pick(sp: Search, key: string): string {
  const v = sp[key];
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

export default function InvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<Search>;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12 pt-4">
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <InvoiceView params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function InvoiceView({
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
        <p className="font-display text-lg font-bold text-ink">Invoice not found</p>
        <Link href="/track" className="mt-3 inline-block text-sm font-semibold text-accent hover:underline">
          Track an order
        </Link>
      </div>
    );
  }
  if (lookup.state === "locked") {
    return <VerifyAccess message="Enter the email or phone number used on this order to open its invoice." />;
  }

  const { order } = lookup;
  const placed = new Date(order.createdAt).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white text-slate-900 shadow-card print:rounded-none print:border-0 print:shadow-none">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 print:hidden">
        <Link
          href={`/order/${order.number}?email=${encodeURIComponent(lookup.email)}`}
          className="text-sm font-semibold text-accent hover:underline"
        >
          ← Back to order
        </Link>
        <PrintButton />
      </div>

      <div className="p-6 sm:p-10 print:p-0">
        {/* Letterhead */}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-5">
          <div>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900">
              OLYSS <span className="text-xs font-medium uppercase tracking-[0.3em] text-slate-500">GADGET</span>
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {site.contact.address}
              <br />
              {site.contact.phone} · {site.contact.email}
              <br />
              {site.tagline}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Invoice</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900">
              {order.invoiceNumber ?? order.number}
            </p>
            <p className="mt-1 text-xs text-slate-500">Issued {placed}</p>
            <p className="text-xs text-slate-500">Order {order.number}</p>
          </div>
        </header>

        {/* Parties */}
        <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Billed to</p>
            <p className="mt-1 font-bold text-slate-900">{order.name}</p>
            <p className="text-slate-600">{order.email}</p>
            <p className="text-slate-600">{order.phone}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Deliver to</p>
            <p className="mt-1 font-semibold text-slate-900">
              {order.pickup ? "Store pickup — Victoria Island" : order.deliveryZone}
            </p>
            <p className="text-slate-600">{order.address}</p>
            {order.estimatedDelivery && (
              <p className="text-xs text-slate-500">{order.estimatedDelivery}</p>
            )}
          </div>
        </div>

        {/* Items */}
        <table className="mt-6 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-300 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
              <th className="py-2 pr-2">Item</th>
              <th className="py-2 pr-2 text-center">Qty</th>
              <th className="py-2 pr-2 text-right">Unit price</th>
              <th className="py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-slate-100 align-top">
                <td className="py-2.5 pr-2">
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    {item.brand} · {item.variantLabel ?? "Standard"} · {conditionLabel(item.condition)}
                    {item.warrantyMonths > 0 ? ` · ${item.warrantyMonths}-month warranty` : ""}
                  </p>
                </td>
                <td className="tnum py-2.5 pr-2 text-center">{item.qty}</td>
                <td className="tnum py-2.5 pr-2 text-right">{naira(item.unitPrice)}</td>
                <td className="tnum py-2.5 text-right font-semibold">{naira(item.unitPrice * item.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="mt-4 flex flex-col items-end gap-1 text-sm">
          <div className="flex w-full max-w-xs justify-between gap-4">
            <span className="text-slate-600">Subtotal</span>
            <span className="tnum font-semibold">{naira(order.subtotal)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex w-full max-w-xs justify-between gap-4">
              <span className="text-slate-600">Promo{order.promoCode ? ` (${order.promoCode})` : ""}</span>
              <span className="tnum font-semibold">− {naira(order.discount)}</span>
            </div>
          )}
          <div className="flex w-full max-w-xs justify-between gap-4">
            <span className="text-slate-600">Delivery</span>
            <span className="tnum font-semibold">
              {order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)}
            </span>
          </div>
          <div className="flex w-full max-w-xs justify-between gap-4 border-t-2 border-slate-900 pt-1.5 text-base font-extrabold">
            <span>Total</span>
            <span className="tnum">{naira(order.total)}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod} ·{" "}
            {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus} · Order{" "}
            {ORDER_STATUS_LABELS[order.status]}
          </p>
        </div>

        <footer className="mt-8 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
          <p className="font-semibold text-slate-700">Genuine product guarantee</p>
          <p>
            Every gadget is verified genuine and inspected before dispatch. Warranty
            covers manufacturing faults for the months shown per item, from the order
            date. Physical damage and liquid damage are not covered. Keep this invoice
            and your warranty card for claims.
          </p>
          <p className="mt-2">
            Questions? WhatsApp {site.contact.phone} quoting order {order.number}.
            Thank you for shopping with {site.name}.
          </p>
        </footer>
      </div>
    </article>
  );
}
