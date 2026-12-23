import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { Search } from "lucide-react";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import {
  AdminNotice,
  Panel,
  pickParam,
  smallInputClass,
  submitClass,
} from "@/components/admin/ui";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders";
import { naira, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

type Search = Record<string, string | string[] | undefined>;

const STATUS_TONE: Record<OrderStatus, "success" | "warning" | "neutral" | "danger" | "accent"> = {
  pending: "warning",
  confirmed: "accent",
  packed: "accent",
  out_for_delivery: "accent",
  delivered: "success",
  cancelled: "danger",
  refunded: "neutral",
};

const TABS: { value: string; label: string }[] = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "packed", label: "Packed" },
  { value: "out_for_delivery", label: "Out for delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

export default function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <OrdersList searchParams={searchParams} />
    </Suspense>
  );
}

async function OrdersList({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const status = pickParam(sp, "status");
  const q = pickParam(sp, "q").trim();

  const db = await getDb();
  const conds: SQL[] = [];
  if (status && status in ORDER_STATUS_LABELS) {
    conds.push(eq(orders.status, status as OrderStatus));
  }
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    conds.push(
      or(
        ilike(orders.number, like),
        ilike(orders.name, like),
        ilike(orders.email, like),
        ilike(orders.phone, like)
      )!
    );
  }

  const rows = await db
    .select()
    .from(orders)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(120);

  return (
    <div className="space-y-4">
      <AdminNotice ok={pickParam(sp, "ok") || undefined} error={pickParam(sp, "error") || undefined} />

      <Panel
        title="Orders"
        description="Confirmed → packed → out for delivery → delivered. Cancelling or refunding returns items to stock."
      >
        <form method="get" className="flex flex-wrap items-end gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
            <input
              name="q"
              defaultValue={q}
              placeholder="Order number, customer, email or phone"
              aria-label="Search orders"
              className={`${smallInputClass} pl-8`}
            />
          </div>
          <button type="submit" className={submitClass}>
            Search
          </button>
          {q && (
            <Link href={`/admin/orders${status ? `?status=${status}` : ""}`} className="text-sm font-semibold text-accent hover:underline">
              Clear
            </Link>
          )}
        </form>

        <div className="rail mt-3 overflow-x-auto pb-1">
          <div className="flex w-max gap-1.5">
            {TABS.map((tab) => (
              <Link
                key={tab.value}
                href={`/admin/orders${tab.value ? `?status=${tab.value}` : ""}${q ? `${tab.value ? "&" : "?"}q=${encodeURIComponent(q)}` : ""}`}
                className={
                  status === tab.value
                    ? "rounded-lg bg-inverse px-3 py-1.5 text-xs font-bold text-ink-inverse"
                    : "rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-2 hover:text-ink"
                }
              >
                {tab.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[0.68rem] font-bold uppercase tracking-wider text-ink-3">
                <th className="pb-2">Order</th>
                <th className="pb-2">Customer</th>
                <th className="pb-2">Delivery</th>
                <th className="pb-2 text-right">Total</th>
                <th className="pb-2">Payment</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((order) => (
                <tr key={order.id}>
                  <td className="py-2.5 pr-3">
                    <Link href={`/admin/orders/${order.id}`} className="font-semibold text-ink hover:text-accent">
                      {order.number}
                    </Link>
                    <span className="block text-xs text-ink-3">{timeAgo(order.createdAt)}</span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="block font-semibold text-ink">{order.name}</span>
                    <span className="block text-xs text-ink-3">{order.email}</span>
                    <span className="block text-xs text-ink-3">{order.phone}</span>
                  </td>
                  <td className="py-2.5 pr-3 text-xs text-ink-2">
                    {order.guest ? "Guest" : "Account"}
                    <span className="block text-ink-3">{order.deliveryZone ?? "—"}</span>
                  </td>
                  <td className="tnum py-2.5 pr-3 text-right font-semibold text-ink">{naira(order.total)}</td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={order.paymentStatus === "paid" ? "success" : order.paymentStatus === "pending" ? "warning" : "neutral"}>
                      {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
                    </Badge>
                  </td>
                  <td className="py-2.5">
                    <Badge tone={STATUS_TONE[order.status]}>{ORDER_STATUS_LABELS[order.status]}</Badge>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-ink-3">
                    No orders match this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
