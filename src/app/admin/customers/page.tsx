import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { MessageCircle, Search, ShieldCheck } from "lucide-react";
import { getDb } from "@/db";
import { orders, users } from "@/db/schema";
import { AdminNotice, Panel, pickParam, smallInputClass } from "@/components/admin/ui";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders";
import { naira, whatsappLink } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };

type PaymentStatus = (typeof orders.$inferSelect)["paymentStatus"];

type Search = Record<string, string | string[] | undefined>;

export default function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <Customers searchParams={searchParams} />
    </Suspense>
  );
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

const paymentTone: Record<PaymentStatus, "success" | "warning" | "neutral" | "danger"> = {
  paid: "success",
  pending: "warning",
  failed: "danger",
  refunded: "neutral",
  cod_pending: "warning",
};

type OrderRow = typeof orders.$inferSelect;

type Contact = {
  email: string;
  name: string;
  phone: string;
  registered: boolean;
  orderRows: OrderRow[];
  spent: number;
  lastAt: Date | null;
};

function formatDate(d: Date) {
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

async function Customers({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const q = pickParam(sp, "q").trim().toLowerCase();
  const db = await getDb();

  const [userRows, orderRows] = await Promise.all([
    db
      .select()
      .from(users)
      .where(eq(users.role, "customer"))
      .orderBy(desc(users.createdAt))
      .limit(500),
    db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(1000),
  ]);

  // Merge registered accounts and guest checkouts into one contact list,
  // keyed by email.
  const contacts = new Map<string, Contact>();
  const getContact = (email: string): Contact => {
    const key = email.trim().toLowerCase();
    let c = contacts.get(key);
    if (!c) {
      c = {
        email: key,
        name: "",
        phone: "",
        registered: false,
        orderRows: [],
        spent: 0,
        lastAt: null,
      };
      contacts.set(key, c);
    }
    return c;
  };

  for (const user of userRows) {
    const c = getContact(user.email);
    c.registered = true;
    c.name = c.name || user.name || "";
    c.phone = c.phone || user.phone || "";
  }

  for (const order of orderRows) {
    const c = getContact(order.email);
    if (!c.name) c.name = order.name;
    if (!c.phone) c.phone = order.phone;
    c.orderRows.push(order);
    if (order.status !== "cancelled" && order.status !== "refunded") {
      c.spent += order.total;
    }
    if (!c.lastAt || order.createdAt > c.lastAt) c.lastAt = order.createdAt;
  }

  let list = [...contacts.values()].sort((a, b) => {
    if (a.lastAt && b.lastAt) return b.lastAt.getTime() - a.lastAt.getTime();
    if (a.lastAt) return -1;
    if (b.lastAt) return 1;
    return b.orderRows.length - a.orderRows.length;
  });

  if (q) {
    const digits = q.replace(/\D/g, "");
    list = list.filter(
      (c) =>
        c.email.includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (digits.length >= 3 && c.phone.replace(/\D/g, "").includes(digits))
    );
  }

  const registeredCount = list.filter((c) => c.registered).length;
  const guestCount = list.length - registeredCount;

  return (
    <div className="space-y-4">
      <AdminNotice
        ok={pickParam(sp, "ok") || undefined}
        error={pickParam(sp, "error") || undefined}
      />

      <Panel
        title="Customers"
        description={`${list.length} shown · ${registeredCount} accounts · ${guestCount} guest checkouts. Orders from the latest 1,000 are grouped by email.`}
        actions={
          <form method="get" action="/admin/customers" className="flex items-center gap-2">
            <label className="relative">
              <span className="sr-only">Search customers</span>
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-3"
                aria-hidden
              />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Email, name or phone"
                className={`${smallInputClass} w-56 pl-8`}
              />
            </label>
            <button type="submit" className="inline-flex h-9 items-center rounded-lg bg-accent px-3 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong">
              Search
            </button>
          </form>
        }
      >
        <div className="space-y-3">
          {list.map((c) => {
            const warranty = c.orderRows
              .map((o) => ({
                order: o,
                refs: Array.isArray(o.warrantyRefs)
                  ? (o.warrantyRefs as {
                      id?: string;
                      itemName?: string;
                      months?: number;
                    }[])
                  : [],
              }))
              .filter((x) => x.refs.length > 0);

            return (
              <details key={c.email} className="rounded-xl border border-line bg-surface p-3">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">
                      {c.name || c.email}
                    </span>
                    <span className="block truncate text-xs text-ink-2">
                      {c.email}
                      {c.phone ? ` · ${c.phone}` : ""}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 text-xs">
                    <Badge tone={c.registered ? "accent" : "neutral"}>
                      {c.registered ? "Account" : "Guest"}
                    </Badge>
                    <Badge tone="neutral">
                      {c.orderRows.length} {c.orderRows.length === 1 ? "order" : "orders"}
                    </Badge>
                    <span className="tnum font-semibold text-ink">{naira(c.spent)}</span>
                  </span>
                </summary>

                <div className="mt-3 space-y-3 border-t border-line pt-3">
                  {c.orderRows.length === 0 ? (
                    <p className="text-sm text-ink-3">
                      Account created — no orders yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {c.orderRows.map((o) => (
                        <li
                          key={o.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                        >
                          <Link
                            href={`/admin/orders/${o.id}`}
                            className="font-semibold text-ink hover:text-accent"
                          >
                            {o.number}
                            <span className="ml-2 font-normal text-ink-3">
                              {formatDate(o.createdAt)}
                            </span>
                          </Link>
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="tnum text-xs font-semibold text-ink">
                              {naira(o.total)}
                            </span>
                            <Badge tone={paymentTone[o.paymentStatus]}>
                              {PAYMENT_STATUS_LABELS[o.paymentStatus] ?? o.paymentStatus}
                            </Badge>
                            <Badge tone={statusTone[o.status]}>
                              {ORDER_STATUS_LABELS[o.status]}
                            </Badge>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {warranty.length > 0 && (
                    <div className="rounded-xl bg-sunken p-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-2">
                        <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden />
                        Warranty records
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-ink-2">
                        {warranty.flatMap(({ order, refs }) =>
                          refs.map((r, i) => (
                            <li key={`${order.id}-${i}`}>
                              {order.number} · {r.itemName ?? "Item"} ·{" "}
                              {r.months ?? 0} months
                              {r.id ? (
                                <>
                                  {" "}
                                  · <span className="font-mono">{r.id}</span>
                                </>
                              ) : null}
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {c.phone && (
                      <a
                        href={whatsappLink(
                          c.phone,
                          `Hi ${c.name || "there"}, it's Olyss about your order.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-success-soft px-3 text-sm font-semibold text-success transition hover:brightness-95"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden />
                        WhatsApp
                      </a>
                    )}
                    <a
                      href={`mailto:${c.email}`}
                      className="inline-flex h-9 items-center rounded-lg border border-line px-3 text-sm font-semibold text-ink transition hover:bg-sunken"
                    >
                      Email
                    </a>
                  </div>
                </div>
              </details>
            );
          })}
          {list.length === 0 && (
            <p className="text-sm text-ink-3">
              {q ? `No customers match “${q}”.` : "No customers yet."}
            </p>
          )}
        </div>
      </Panel>
    </div>
  );
}
