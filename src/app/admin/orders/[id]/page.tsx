import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { ArrowLeft, MessageCircle, Printer, ShieldCheck } from "lucide-react";
import {
  saveOrderItemImei,
  setOrderStatus,
} from "@/app/admin/actions";
import {
  AdminNotice,
  Panel,
  ghostBtnClass,
  pickParam,
  smallInputClass,
  smallLabelClass,
  submitClass,
} from "@/components/admin/ui";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  getOrderById,
  type OrderStatus,
  type StatusEvent,
  type WarrantyRef,
} from "@/lib/orders";
import { naira, whatsappLink } from "@/lib/utils";

export const metadata: Metadata = { title: "Order" };

type Search = Record<string, string | string[] | undefined>;

export default function AdminOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <OrderDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const NEXT_ACTIONS: { status: OrderStatus; label: string; show: OrderStatus[]; danger?: boolean }[] = [
  { status: "confirmed", label: "Mark confirmed", show: ["pending"] },
  { status: "packed", label: "Mark packed", show: ["confirmed"] },
  { status: "out_for_delivery", label: "Out for delivery", show: ["packed", "confirmed"] },
  { status: "delivered", label: "Mark delivered", show: ["out_for_delivery", "packed", "confirmed"] },
  { status: "cancelled", label: "Cancel order", show: ["pending", "confirmed", "packed", "out_for_delivery"], danger: true },
  { status: "refunded", label: "Mark refunded", show: ["pending", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled"], danger: true },
];

const ALL_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "packed",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "refunded",
];

async function OrderDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  await io();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const order = await getOrderById(decodeURIComponent(id));
  if (!order) notFound();

  const history = (order.statusHistory as StatusEvent[]) ?? [];
  const warrantyRefs = (order.warrantyRefs as WarrantyRef[]) ?? [];
  const wa = whatsappLink(
    order.phone.startsWith("0") ? `234${order.phone.slice(1)}` : order.phone,
    `Hello ${order.name}, this is Olyss Gadget about your order ${order.number}.`
  );

  return (
    <div className="space-y-4">
      <AdminNotice ok={pickParam(sp, "ok") || undefined} error={pickParam(sp, "error") || undefined} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            All orders
          </Link>
          <h2 className="mt-1 font-display text-xl font-extrabold text-ink">
            Order {order.number}
          </h2>
          <p className="text-xs text-ink-3">
            Placed {order.createdAt.toLocaleString("en-NG")} · {order.guest ? "Guest checkout" : "Customer account"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={order.paymentStatus === "paid" ? "success" : order.paymentStatus === "pending" ? "warning" : "neutral"}>
            {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
          </Badge>
          <Badge tone="accent">{ORDER_STATUS_LABELS[order.status]}</Badge>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Panel title="Items" description="Record the IMEI once the device is assigned.">
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-sunken">
                      {item.image && <Image src={item.image} alt="" fill sizes="56px" className="object-cover" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/product/${item.slug}`} className="font-semibold text-ink hover:text-accent">
                        {item.name}
                      </Link>
                      <p className="text-xs text-ink-3">
                        {item.brand} · {item.variantLabel} · Qty {item.qty} · {naira(item.unitPrice)} each
                      </p>
                      <form action={saveOrderItemImei} className="mt-2 flex flex-wrap items-end gap-2">
                        <input type="hidden" name="itemId" value={item.id} />
                        <input type="hidden" name="orderId" value={order.id} />
                        <label className="min-w-[180px] flex-1">
                          <span className={smallLabelClass}>IMEI / serial</span>
                          <input
                            name="imei"
                            defaultValue={item.imei ?? ""}
                            placeholder="e.g. 356789104512345"
                            className={`${smallInputClass} mt-1 font-mono`}
                          />
                        </label>
                        <button type="submit" className={submitClass}>
                          Save IMEI
                        </button>
                      </form>
                    </div>
                    <span className="tnum shrink-0 text-sm font-bold text-ink">
                      {naira(item.unitPrice * item.qty)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
              <div className="flex justify-between text-ink-2">
                <dt>Subtotal</dt>
                <dd className="tnum">{naira(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Promo {order.promoCode}</dt>
                  <dd className="tnum">−{naira(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-ink-2">
                <dt>Delivery ({order.pickup ? "Pickup" : order.deliveryZone ?? "—"})</dt>
                <dd className="tnum">{order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-1.5 font-bold text-ink">
                <dt>Total</dt>
                <dd className="tnum">{naira(order.total)}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Status history">
            <ol className="space-y-2.5">
              {history.map((event, index) => (
                <li key={index} className="flex items-start gap-2.5 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden />
                  <div>
                    <p className="font-semibold text-ink">
                      {ORDER_STATUS_LABELS[event.status] ?? event.status}
                      <span className="ml-2 text-xs font-normal text-ink-3">
                        {new Date(event.at).toLocaleString("en-NG")}
                      </span>
                    </p>
                    {event.note && <p className="text-xs text-ink-2">{event.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Update status">
            <div className="flex flex-wrap gap-2">
              {NEXT_ACTIONS.filter((action) => action.show.includes(order.status) && action.status !== order.status).map((action) => (
                <form key={action.status} action={setOrderStatus}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="status" value={action.status} />
                  <button
                    type="submit"
                    className={
                      action.danger
                        ? "inline-flex h-9 cursor-pointer items-center rounded-lg border border-danger/40 px-3 text-sm font-semibold text-danger transition hover:bg-danger-soft"
                        : submitClass
                    }
                  >
                    {action.label}
                  </button>
                </form>
              ))}
            </div>
            <form action={setOrderStatus} className="mt-3 space-y-2 border-t border-line pt-3">
              <input type="hidden" name="orderId" value={order.id} />
              <label className="block">
                <span className={smallLabelClass}>Custom status</span>
                <select name="status" defaultValue={order.status} className={`${smallInputClass} mt-1`}>
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className={smallLabelClass}>Note for the customer (optional)</span>
                <input name="note" placeholder="e.g. Rider: Tunde — 080…" className={`${smallInputClass} mt-1`} />
              </label>
              <button type="submit" className={submitClass}>
                Save status
              </button>
            </form>
          </Panel>

          <Panel title="Customer & delivery">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">Name</dt>
                <dd className="text-right font-semibold text-ink">{order.name}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">Phone</dt>
                <dd className="text-right font-semibold text-ink">{order.phone}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">Email</dt>
                <dd className="break-all text-right font-semibold text-ink">{order.email}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">Payment</dt>
                <dd className="text-right text-ink">{PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}</dd>
              </div>
              {order.paymentRef && (
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-3">Reference</dt>
                  <dd className="break-all text-right font-mono text-xs text-ink-2">{order.paymentRef}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-ink-3">Zone</dt>
                <dd className="text-right text-ink">{order.deliveryZone ?? "—"}</dd>
              </div>
              <div className="border-t border-line pt-2">
                <dt className="text-ink-3">Address</dt>
                <dd className="mt-0.5 text-ink">
                  {order.address || "—"}
                  {order.landmark && <span className="block text-xs text-ink-2">Landmark: {order.landmark}</span>}
                </dd>
              </div>
              {order.note && (
                <div className="border-t border-line pt-2">
                  <dt className="text-ink-3">Customer note</dt>
                  <dd className="mt-0.5 text-ink">{order.note}</dd>
                </div>
              )}
            </dl>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={wa} target="_blank" rel="noopener noreferrer" className={ghostBtnClass}>
                <MessageCircle className="h-4 w-4" aria-hidden />
                WhatsApp customer
              </a>
              <Link href={`/order/${order.number}?email=${encodeURIComponent(order.email)}`} className={ghostBtnClass}>
                Customer view
              </Link>
            </div>
          </Panel>

          <Panel title="Documents">
            <div className="flex flex-wrap gap-2">
              <Link href={`/order/${order.number}/invoice?email=${encodeURIComponent(order.email)}`} className={ghostBtnClass}>
                <Printer className="h-4 w-4" aria-hidden />
                Invoice
              </Link>
              <Link href={`/order/${order.number}/warranty?email=${encodeURIComponent(order.email)}`} className={ghostBtnClass}>
                <ShieldCheck className="h-4 w-4" aria-hidden />
                Warranty
              </Link>
            </div>
            {warrantyRefs.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-xs text-ink-2">
                {warrantyRefs.map((ref) => (
                  <li key={ref.id} className="flex justify-between gap-2">
                    <span className="font-mono font-semibold text-ink">{ref.id}</span>
                    <span>
                      {ref.itemName} · {ref.months} mo · till {new Date(ref.expiresAt).toLocaleDateString("en-NG")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
