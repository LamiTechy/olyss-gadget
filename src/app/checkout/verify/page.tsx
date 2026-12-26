import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AutoRefresh } from "@/components/order/auto-refresh";
import {
  getOrderByPaymentRef,
  markOrderPaid,
} from "@/lib/orders";
import { paystackConfigured, verifyPaystack } from "@/lib/paystack";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Verifying payment",
  robots: { index: false, follow: false },
};

type Search = Record<string, string | string[] | undefined>;

function pick(sp: Search, key: string): string {
  const v = sp[key];
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

export default function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-16 pt-10">
      <Suspense fallback={<Skeleton className="h-56 w-full rounded-2xl" />}>
        <VerifyView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function VerifyView({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const reference = pick(sp, "reference") || pick(sp, "trxref");
  const simulated = pick(sp, "simulated") === "1" && !paystackConfigured;

  if (!reference) {
    return <Result tone="error" title="Missing payment reference" message="We could not find a payment to verify. If you were charged, contact us on WhatsApp and we will sort it out." orderUrl={null} />;
  }

  const order = await getOrderByPaymentRef(reference).catch(() => null);
  if (!order) {
    return <Result tone="error" title="Payment not found" message="We could not match that payment to an order. If you were charged, contact us on WhatsApp with your bank receipt." orderUrl={null} />;
  }

  const orderUrl = `/order/${order.number}?email=${encodeURIComponent(order.email)}&placed=1`;

  // Already paid (webhook arrived first, or the customer refreshed).
  if (order.paymentStatus === "paid") {
    redirect(orderUrl);
  }

  if (simulated) {
    // Demo mode only: no Paystack key configured on this store yet.
    await markOrderPaid(reference, order.total);
    redirect(orderUrl);
  }

  const result = await verifyPaystack(reference);

  if (result.status === "success") {
    await markOrderPaid(reference, result.amountNaira ?? order.total);
    redirect(orderUrl);
  }

  if (result.status === "pending") {
    return (
      <Result
        tone="pending"
        title="Payment is still processing"
        message={`We have not received confirmation yet for order ${order.number}. This can take a minute. Refresh this page, or check your order for the latest status. If money left your account, your order will confirm automatically.`}
        orderUrl={`/order/${order.number}?email=${encodeURIComponent(order.email)}`}
        reference={reference}
      />
    );
  }

  return (
    <Result
      tone="error"
      title="Payment was not completed"
      message={`Your order ${order.number} is saved but unpaid. No stock is guaranteed until payment is confirmed. You can try again from your order page or contact us to complete payment.`}
      orderUrl={`/order/${order.number}?email=${encodeURIComponent(order.email)}`}
      reference={reference}
    />
  );
}

function Result({
  tone,
  title,
  message,
  orderUrl,
  reference,
}: {
  tone: "error" | "pending";
  title: string;
  message: string;
  orderUrl: string | null;
  reference?: string;
}) {
  const Icon = tone === "error" ? XCircle : Clock;
  return (
    <div className="rounded-2xl border border-line bg-raised p-6 text-center shadow-card">
      <Icon
        className={
          tone === "error"
            ? "mx-auto h-12 w-12 text-danger"
            : "mx-auto h-12 w-12 text-warning"
        }
        aria-hidden
      />
      <h1 className="mt-3 font-display text-xl font-extrabold text-ink">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-2">{message}</p>
      {reference && (
        <p className="mt-2 text-xs text-ink-3">
          Reference: <span className="font-mono">{reference}</span>
        </p>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {orderUrl && (
          <Link
            href={orderUrl}
            className="inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong"
          >
            View my order
          </Link>
        )}
        <a
          href={whatsappLink(
            site.contact.whatsapp,
            `Hi ${site.shortName}, I have a payment question${reference ? ` (ref ${reference})` : ""}.`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center rounded-xl border border-line-strong px-5 text-sm font-semibold text-ink transition hover:bg-sunken"
        >
          Chat on WhatsApp
        </a>
        <Link
          href="/shop"
          className="inline-flex h-11 items-center rounded-xl px-4 text-sm font-semibold text-ink-2 transition hover:bg-sunken"
        >
          Back to shop
        </Link>
      </div>
      {tone === "pending" && (
        <>
          <AutoRefresh seconds={6} />
          <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-ink-3">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
            Safe to close this page — confirmation is automatic.
          </p>
        </>
      )}
    </div>
  );
}
