import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { and, asc, count, desc, eq, lte, sql } from "drizzle-orm";
import {
  AlertTriangle,
  Banknote,
  Clock,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";
import { getDb } from "@/db";
import {
  categories,
  instalmentRequests,
  orderItems,
  orders,
  products,
  reviews,
  tradeIns,
  users,
} from "@/db/schema";
import { AdminNotice, Panel, pickParam } from "@/components/admin/ui";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/orders";
import { naira, pluralize } from "@/lib/utils";

type Search = Record<string, string | string[] | undefined>;

export default function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <Overview searchParams={searchParams} />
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

async function Overview({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const db = await getDb();
  const activeOrder = sql`${orders.status} not in ('cancelled', 'refunded')`;
  // eslint-disable-next-line react-hooks/purity -- request-time admin view: "last hour" window is judged against the current clock
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);

  const [
    salesRows,
    paidRows,
    pendingRows,
    abandonedRows,
    bestsellerRows,
    lowStockRows,
    categoryRows,
    recentRows,
    customerRows,
    productRows,
    pendingReviewRows,
    tradeInRows,
    instalmentRows,
  ] = await Promise.all([
    db
      .select({
        revenue: sql<number>`coalesce(sum(${orders.total}), 0)`,
        n: count(),
      })
      .from(orders)
      .where(activeOrder),
    db
      .select({ revenue: sql<number>`coalesce(sum(${orders.total}), 0)` })
      .from(orders)
      .where(eq(orders.paymentStatus, "paid")),
    db
      .select({ n: count() })
      .from(orders)
      .where(eq(orders.status, "pending")),
    db
      .select({
        n: count(),
        value: sql<number>`coalesce(sum(${orders.total}), 0)`,
      })
      .from(orders)
      .where(
        and(
          eq(orders.status, "pending"),
          eq(orders.paymentStatus, "pending"),
          lte(orders.createdAt, hourAgo)
        )
      ),
    db
      .select({
        name: orderItems.name,
        slug: orderItems.slug,
        qty: sql<number>`sum(${orderItems.qty})`,
        revenue: sql<number>`sum(${orderItems.qty} * ${orderItems.unitPrice})`,
      })
      .from(orderItems)
      .groupBy(orderItems.name, orderItems.slug)
      .orderBy(desc(sql`sum(${orderItems.qty})`))
      .limit(6),
    db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        stock: products.stock,
        lowStockAt: products.lowStockAt,
      })
      .from(products)
      .where(and(eq(products.archived, false), sql`${products.stock} <= ${products.lowStockAt}`))
      .orderBy(asc(products.stock))
      .limit(8),
    db
      .select({
        category: categories.name,
        qty: sql<number>`coalesce(sum(${orderItems.qty}), 0)`,
        revenue: sql<number>`coalesce(sum(${orderItems.qty} * ${orderItems.unitPrice}), 0)`,
      })
      .from(categories)
      .leftJoin(products, eq(products.categoryId, categories.id))
      .leftJoin(
        orderItems,
        sql`${orderItems.productId} = ${products.id} and ${orderItems.orderId} in (select id from orders where status not in ('cancelled', 'refunded'))`
      )
      .groupBy(categories.id, categories.name)
      .orderBy(desc(sql`coalesce(sum(${orderItems.qty} * ${orderItems.unitPrice}), 0)`)),
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(8),
    db
      .select({ n: count() })
      .from(users)
      .where(eq(users.role, "customer")),
    db
      .select({ n: count() })
      .from(products)
      .where(eq(products.archived, false)),
    db
      .select({ n: count() })
      .from(reviews)
      .where(eq(reviews.status, "pending")),
    db
      .select({ n: count() })
      .from(tradeIns)
      .where(eq(tradeIns.status, "new")),
    db
      .select({ n: count() })
      .from(instalmentRequests)
      .where(eq(instalmentRequests.status, "new")),
  ]);

  const revenue = Number(salesRows[0]?.revenue ?? 0);
  const orderCount = Number(salesRows[0]?.n ?? 0);
  const paidRevenue = Number(paidRows[0]?.revenue ?? 0);
  const pendingCount = Number(pendingRows[0]?.n ?? 0);
  const abandonedCount = Number(abandonedRows[0]?.n ?? 0);
  const abandonedValue = Number(abandonedRows[0]?.value ?? 0);
  const avgOrder = orderCount > 0 ? Math.round(revenue / orderCount) : 0;
  const newRequests = Number(tradeInRows[0]?.n ?? 0) + Number(instalmentRows[0]?.n ?? 0);

  const stats = [
    {
      icon: Banknote,
      label: "Order value (active)",
      value: naira(revenue),
      hint: `${naira(paidRevenue)} paid online · avg ${naira(avgOrder)}`,
    },
    {
      icon: ShoppingBag,
      label: "Orders",
      value: String(orderCount),
      hint: `${pendingCount} pending payment`,
    },
    {
      icon: Clock,
      label: "Abandoned carts",
      value: String(abandonedCount),
      hint: `${naira(abandonedValue)} unpaid after 1 hour`,
    },
    {
      icon: Users,
      label: "Customers",
      value: String(Number(customerRows[0]?.n ?? 0)),
      hint: `${Number(productRows[0]?.n ?? 0)} live products`,
    },
  ];

  return (
    <div className="space-y-5">
      <AdminNotice ok={pickParam(sp, "ok") || undefined} error={pickParam(sp, "error") || undefined} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ icon: Icon, label, value, hint }) => (
          <div key={label} className="rounded-2xl border border-line bg-raised p-4 shadow-card">
            <Icon className="h-4 w-4 text-accent" aria-hidden />
            <p className="mt-2 text-xs font-bold uppercase tracking-wide text-ink-3">{label}</p>
            <p className="tnum mt-1 font-display text-xl font-extrabold text-ink">{value}</p>
            <p className="mt-0.5 text-xs text-ink-3">{hint}</p>
          </div>
        ))}
      </div>

      {(newRequests > 0 || Number(pendingReviewRows[0]?.n ?? 0) > 0) && (
        <div className="flex flex-wrap gap-2">
          {newRequests > 0 && (
            <Link
              href="/admin/requests"
              className="inline-flex items-center gap-2 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-2 text-sm font-semibold text-warning"
            >
              <AlertTriangle className="h-4 w-4" aria-hidden />
              {newRequests} new {pluralize(newRequests, "request")} waiting
            </Link>
          )}
          {Number(pendingReviewRows[0]?.n ?? 0) > 0 && (
            <Link
              href="/admin/reviews"
              className="inline-flex items-center gap-2 rounded-xl border border-accent/30 bg-accent-soft px-3.5 py-2 text-sm font-semibold text-accent"
            >
              {Number(pendingReviewRows[0]?.n ?? 0)} {pluralize(Number(pendingReviewRows[0]?.n ?? 0), "review")} to approve
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Bestsellers" description="By units sold across all orders.">
          {bestsellerRows.length === 0 ? (
            <p className="text-sm text-ink-3">No sales yet.</p>
          ) : (
            <ol className="space-y-2">
              {bestsellerRows.map((row, index) => (
                <li key={row.slug} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="tnum grid h-6 w-6 shrink-0 place-items-center rounded-full bg-chip text-xs font-bold text-ink-2">
                      {index + 1}
                    </span>
                    <Link href={`/product/${row.slug}`} className="truncate font-semibold text-ink hover:text-accent">
                      {row.name}
                    </Link>
                  </span>
                  <span className="tnum shrink-0 text-xs text-ink-2">
                    {Number(row.qty)} sold · {naira(Number(row.revenue))}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel
          title="Low stock"
          description="Products at or below their low-stock threshold."
          actions={
            <Link href="/admin/inventory?low=1" className="text-sm font-semibold text-accent hover:underline">
              Manage stock
            </Link>
          }
        >
          {lowStockRows.length === 0 ? (
            <p className="text-sm text-ink-3">Everything is well stocked.</p>
          ) : (
            <ul className="space-y-2">
              {lowStockRows.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 text-sm">
                  <Link href={`/admin/products/${row.id}`} className="truncate font-semibold text-ink hover:text-accent">
                    {row.name}
                  </Link>
                  <Badge tone={row.stock <= 0 ? "danger" : "warning"}>
                    <Package className="h-3 w-3" aria-hidden />
                    {row.stock <= 0 ? "Out of stock" : `${row.stock} left`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Category performance" description="Revenue and units by category.">
          <ul className="space-y-2">
            {categoryRows.map((row) => (
              <li key={row.category} className="flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-ink">{row.category}</span>
                <span className="tnum text-xs text-ink-2">
                  {Number(row.qty)} sold · {naira(Number(row.revenue))}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Recent orders"
          actions={
            <Link href="/admin/orders" className="text-sm font-semibold text-accent hover:underline">
              All orders
            </Link>
          }
        >
          {recentRows.length === 0 ? (
            <p className="text-sm text-ink-3">No orders yet.</p>
          ) : (
            <ul className="space-y-2">
              {recentRows.map((order) => (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <Link href={`/admin/orders/${order.id}`} className="font-semibold text-ink hover:text-accent">
                    {order.number}
                    <span className="ml-2 font-normal text-ink-3">{order.name}</span>
                  </Link>
                  <span className="flex items-center gap-2">
                    <span className="tnum text-xs text-ink-2">{naira(order.total)}</span>
                    <Badge tone={statusTone[order.status]}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
