import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import {
  CheckCircle2,
  Clock,
  Download,
  FileText,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/button";
import { PrintButton } from "@/components/ui/print-button";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusSteps } from "@/components/order/order-status-steps";
import { CartSettler } from "@/components/order/cart-settler";
import { PayNowButton } from "@/components/order/pay-now-button";
import { VerifyAccess } from "@/components/order/verify-access";
import { lookupOrder, warrantyCardsFor } from "@/lib/order-access";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders";
import { site, naming } from "@/lib/site";
import { conditionLabel, naira, whatsappLink } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

type Search = Record<string, string | string[] | undefined>;

function pick(sp: Search, key: string): string {
  const v = sp[key];
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

const statusTone: Record<OrderStatus, "success" | "warning" | "neutral" | "danger" | "accent"> = {
  pending: "warning",
  confirmed: "accent",
  packed: "accent",
  out_for_delivery: "accent",
  delivered: "success",
  cancelled: "danger",
  refunded: "neutral",
};

export default function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<Search>;
}) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-12 pt-4">
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <OrderView params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OrderView({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<Search>;
}) {
  await io();
  const { number } = await params;
  const sp = await searchParams;
  const contact = pick(sp, "email");
  const justPlaced = pick(sp, "placed") === "1";

  const lookup = await lookupOrder(number, contact);

  if (lookup.state === "not_found") {
    return (
      <div className="mx-auto mt-8 max-w-md rounded-2xl border border-line bg-raised p-6 text-center">
        <h1 className="font-display text-xl font-extrabold text-ink">
          Order not found
        </h1>
        <p className="mt-2 text-sm text-ink-2">
          Check the order number and try again. Order numbers look like
          OL-XXXXXXX.
        </p>
        <Link
          href="/track"
          className="mt-4 inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-bold text-accent-contrast"
        >
          Track an order
        </Link>
      </div>
    );
  }

  if (lookup.state === "locked") {
    return <VerifyAccess hint="This protects your delivery details and invoice." />;
  }

  const { order, email } = lookup;
  const access = `email=${encodeURIComponent(email)}`;
  const placedPaid = order.paymentStatus === "paid" || order.paymentMethod === "pay_on_delivery";
  const showPayNow =
    order.paymentMethod === "paystack" &&
    order.paymentStatus !== "paid" &&
    order.status !== "cancelled" &&
    order.status !== "refunded";
  const cards = warrantyCardsFor(order);
  const timeline = Array.isArray(order.statusHistory)
    ? (order.statusHistory as { status: OrderStatus; at: string; note?: string }[])
    : [];
  const waHref = whatsappLink(
    site.contact.whatsapp,
    `Hi ${site.shortName}, I need help with order ${order.number}.`
  );

  return (
    <article className="space-y-5">
      <CartSettler orderNumber={order.number} settled={placedPaid} />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-3">
            Order
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {order.number}
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Placed{" "}
            {new Date(order.createdAt).toLocaleDateString("en-NG", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}{" "}
            · {order.items.reduce((n, i) => n + i.qty, 0)} item
            {order.items.reduce((n, i) => n + i.qty, 0) === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={statusTone[order.status]}>
            {ORDER_STATUS_LABELS[order.status]}
          </Badge>
          <Badge tone={order.paymentStatus === "paid" ? "success" : order.paymentStatus === "pending" ? "warning" : "neutral"}>
            {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
          </Badge>
        </div>
      </header>

      {justPlaced && placedPaid && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-success/30 bg-success-soft p-4"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden />
          <div>
            <p className="font-display text-base font-bold text-ink">
              Thank you, {order.name.split(" ")[0]}! Your order is confirmed.
            </p>
            <p className="mt-0.5 text-sm text-ink-2">
              {order.paymentMethod === "pay_on_delivery"
                ? "Have the exact amount ready when your rider arrives."
                : "Your payment was received."}{" "}
              Your receipt is ready — download the invoice below or keep it in
              your email.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href={`/order/${order.number}/invoice?${access}`}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-success px-4 text-sm font-bold text-white transition hover:brightness-95"
              >
                <FileText className="h-4 w-4" aria-hidden />
                View receipt
              </Link>
            </div>
          </div>
        </div>
      )}

      {justPlaced && !placedPaid && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning-soft p-4"
        >
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
          <div>
            <p className="font-display text-base font-bold text-ink">
              Almost there — finish your payment
            </p>
            <p className="mt-0.5 text-sm text-ink-2">
              Your order is saved and your gadget is held briefly while payment
              confirms. If you already paid, refresh this page in a minute.
            </p>
            {showPayNow && (
              <div className="mt-3">
                <PayNowButton orderNumber={order.number} email={email} total={order.total} />
              </div>
            )}
          </div>
        </div>
      )}

      {order.status === "cancelled" || order.status === "refunded" ? (
        <div className="rounded-2xl border border-danger/30 bg-danger-soft p-4">
          <p className="font-display text-base font-bold text-ink">
            Order {ORDER_STATUS_LABELS[order.status].toLowerCase()}
          </p>
          <p className="mt-0.5 text-sm text-ink-2">
            {order.status === "refunded"
              ? "Your refund has been processed. Banks take 3–7 working days to post it."
              : "This order was cancelled. Any payment made is refunded to source."}
          </p>
        </div>
      ) : order.status === "pending" ? (
        <div className="rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm text-ink-2">
          <strong className="text-ink">Awaiting payment.</strong> We start packing
          as soon as payment is confirmed. Need help?{" "}
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent hover:underline">
            Chat on WhatsApp
          </a>
          .
          {showPayNow && (
            <div className="mt-3">
              <PayNowButton orderNumber={order.number} email={email} total={order.total} />
            </div>
          )}
        </div>
      ) : (
        <OrderStatusSteps status={order.status} />
      )}

      {/* Items */}
      <section className="overflow-hidden rounded-2xl border border-line bg-raised">
        <h2 className="border-b border-line px-4 py-3 font-display text-base font-bold text-ink">
          Items
        </h2>
        <ul className="divide-y divide-line">
          {order.items.map((item) => (
            <li key={item.id} className="flex gap-3 p-4">
              <Link
                href={`/product/${item.slug}`}
                className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sunken"
              >
                {item.image ? (
                  <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
                ) : null}
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-[0.68rem] font-bold uppercase tracking-wider text-ink-3">
                  {item.brand}
                </p>
                <Link
                  href={`/product/${item.slug}`}
                  className="text-sm font-bold text-ink hover:text-accent"
                >
                  {item.name}
                </Link>
                <p className="mt-0.5 text-xs text-ink-2">
                  {item.variantLabel ?? "Standard"} · {conditionLabel(item.condition)}
                  {item.warrantyMonths > 0 ? ` · ${item.warrantyMonths}-month warranty` : ""}
                </p>
              </div>
              <div className="text-right">
                <p className="tnum text-sm font-bold text-ink">
                  {naira(item.unitPrice * item.qty)}
                </p>
                <p className="tnum text-xs text-ink-3">Qty {item.qty}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Delivery */}
        <section className="rounded-2xl border border-line bg-raised p-4 text-sm">
          <h2 className="font-display text-base font-bold text-ink">Delivery</h2>
          <p className="mt-2 font-semibold text-ink">
            {order.pickup ? "Store pickup" : order.deliveryZone}
          </p>
          <p className="mt-0.5 text-ink-2">{order.address}</p>
          {order.landmark && <p className="text-ink-2">Landmark: {order.landmark}</p>}
          {order.estimatedDelivery && (
            <p className="mt-1 text-xs text-ink-3">Estimate: {order.estimatedDelivery}</p>
          )}
          {order.note && <p className="mt-1 text-xs text-ink-3">Note: {order.note}</p>}
        </section>

        {/* Payment & totals */}
        <section className="rounded-2xl border border-line bg-raised p-4 text-sm">
          <h2 className="font-display text-base font-bold text-ink">Payment</h2>
          <p className="mt-2 text-ink-2">
            {order.paymentStatus === "paid" && order.paidAt
              ? `Paid on ${new Date(order.paidAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}`
              : PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
            {" · "}
            {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}
          </p>
          <dl className="mt-3 space-y-1">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-2">Subtotal</dt>
              <dd className="tnum font-semibold text-ink">{naira(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-ink-2">
                  Promo{order.promoCode ? ` (${order.promoCode})` : ""}
                </dt>
                <dd className="tnum font-semibold text-success">− {naira(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-ink-2">Delivery</dt>
              <dd className="tnum font-semibold text-ink">
                {order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-line pt-1.5">
              <dt className="font-semibold text-ink">Total</dt>
              <dd className="tnum font-display text-base font-extrabold text-ink">
                {naira(order.total)}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {cards.length > 0 && (
        <section className="rounded-2xl border border-line bg-raised p-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
            <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
            Warranty records
          </h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {cards.map((card) => (
              <li key={card.ref} className="rounded-xl bg-sunken px-3 py-2.5 text-sm">
                <p className="font-semibold text-ink">{card.itemName}</p>
                <p className="mt-0.5 text-xs text-ink-2">
                  {card.months} months ·{" "}
                  <span className="font-mono">{card.ref}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Documents & actions */}
      <section className="rounded-2xl border border-line bg-raised p-4">
        <h2 className="font-display text-base font-bold text-ink">Documents</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href={`/order/${order.number}/invoice?${access}`}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line-strong px-4 text-sm font-semibold text-ink transition hover:bg-sunken"
          >
            <FileText className="h-4 w-4" aria-hidden />
            Download invoice
          </Link>
          {cards.length > 0 && (
            <Link
              href={`/order/${order.number}/warranty?${access}`}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-line-strong px-4 text-sm font-semibold text-ink transition hover:bg-sunken"
            >
              <Download className="h-4 w-4" aria-hidden />
              Warranty card
            </Link>
          )}
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-success-soft px-4 text-sm font-semibold text-success transition hover:brightness-95"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            Order on WhatsApp
          </a>
          <Link
            href="/shop"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong"
          >
            Keep shopping
          </Link>
        </div>
        <p className="mt-3 text-xs text-ink-3">
          Invoice {order.invoiceNumber ?? order.number}. Tip: open the invoice and use
          &ldquo;Print / Save as PDF&rdquo; to keep a copy. {naming.wishlist} and orders
          stay available in your account.
        </p>
      </section>

      {timeline.length > 1 && (
        <section className="rounded-2xl border border-line bg-surface p-4">
          <h2 className="font-display text-base font-bold text-ink">Order updates</h2>
          <ul className="mt-2 space-y-1.5 text-sm">
            {timeline
              .slice()
              .reverse()
              .map((event, index) => (
                <li key={`${event.at}-${index}`} className="flex items-start gap-2 text-ink-2">
                  <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span>
                    <strong className="text-ink">
                      {ORDER_STATUS_LABELS[event.status] ?? event.status}
                    </strong>{" "}
                    · {new Date(event.at).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    {event.note ? ` — ${event.note}` : ""}
                  </span>
                </li>
              ))}
          </ul>
        </section>
      )}

      <div className="flex justify-center print:hidden">
        <PrintButton label="Print order summary" />
      </div>
    </article>
  );
}
