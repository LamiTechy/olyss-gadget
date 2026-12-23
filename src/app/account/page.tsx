import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { count, desc, eq, or } from "drizzle-orm";
import { Bell, Crown, FileText, Heart, Package, Repeat, ShieldCheck } from "lucide-react";
import { getDb } from "@/db";
import { addresses, orders, savedItems } from "@/db/schema";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "@/components/auth/auth-forms";
import {
  AddressManager,
  PushToggle,
  SignOutButton,
  type AccountAddress,
} from "@/components/account/account-client";
import { getSessionUser } from "@/lib/auth-helpers";
import { googleEnabled } from "@/auth.config";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders";
import { naming } from "@/lib/site";
import { naira, pluralize } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Your account",
  description:
    "Your Olyss Gadget account — order history, saved addresses, warranty records and notification settings.",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-12">
      <Suspense fallback={<Skeleton className="mt-6 h-96 w-full rounded-2xl" />}>
        <AccountView />
      </Suspense>
    </div>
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

async function AccountView() {
  await io();
  const user = await getSessionUser();

  if (!user) {
    return (
      <div className="pb-6">
        <LoginForm callbackUrl="/account" googleEnabled={googleEnabled} />
        <p className="mx-auto mt-4 max-w-md text-center text-xs text-ink-3">
          You can also{" "}
          <Link href="/track" className="font-semibold text-accent hover:underline">
            track an order
          </Link>{" "}
          with your order number — no account needed.
        </p>
      </div>
    );
  }

  const db = await getDb();
  const email = (user.email ?? "").toLowerCase();
  const [myOrders, myAddresses, savedRows] = await Promise.all([
    db
      .select()
      .from(orders)
      .where(or(eq(orders.userId, user.id), eq(orders.email, email)))
      .orderBy(desc(orders.createdAt))
      .limit(30),
    db.select().from(addresses).where(eq(addresses.userId, user.id)),
    db
      .select({ n: count() })
      .from(savedItems)
      .where(eq(savedItems.userId, user.id)),
  ]);

  const warrantyRecords = myOrders.flatMap((order) => {
    const refs = Array.isArray(order.warrantyRefs)
      ? (order.warrantyRefs as { id?: string; itemName?: string; months?: number; expiresAt?: string }[])
      : [];
    return refs.map((ref) => ({
      ...ref,
      orderNumber: order.number,
      orderEmail: order.email,
    }));
  });

  const savedCount = savedRows[0]?.n ?? 0;

  return (
    <div className="space-y-6">
      <header className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Profile</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">
            Hello, {user.name?.split(" ")[0] ?? "there"}
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            {user.email}
            {user.role === "admin" && (
              <Badge tone="accent" className="ml-2">Admin</Badge>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex h-11 items-center rounded-xl bg-inverse px-4 text-sm font-bold text-ink-inverse transition hover:opacity-90"
            >
              Admin dashboard
            </Link>
          )}
          <SignOutButton />
        </div>
      </header>

      {/* Quick links */}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <QuickLink href="/wishlist" icon={Heart} label={naming.wishlistLong} hint={`${pluralize(savedCount, "saved item")}`} />
        <QuickLink href="/track" icon={Package} label="Track order" hint="Any order number" />
        <QuickLink href="/swap" icon={Repeat} label={naming.swap} hint="Trade in a device" />
        <QuickLink href="/blog" icon={Crown} label={naming.rewards} hint="Tips & guides" />
      </ul>

      {/* Orders */}
      <section className="rounded-2xl border border-line bg-raised p-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
          <FileText className="h-4 w-4 text-accent" aria-hidden />
          Order history
        </h2>
        {myOrders.length === 0 ? (
          <p className="mt-2 text-sm text-ink-2">
            No orders yet. When you place an order it will appear here with its
            invoice and warranty card.{" "}
            <Link href="/shop" className="font-semibold text-accent hover:underline">
              Start shopping
            </Link>
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {myOrders.map((order) => {
              const link = `/order/${order.number}?email=${encodeURIComponent(order.email)}`;
              return (
                <li
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface p-3"
                >
                  <div className="min-w-0">
                    <Link href={link} className="font-semibold text-ink hover:text-accent">
                      {order.number}
                    </Link>
                    <p className="text-xs text-ink-3">
                      {new Date(order.createdAt).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      · {naira(order.total)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={statusTone[order.status]}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </Badge>
                    <Badge tone={order.paymentStatus === "paid" ? "success" : "neutral"}>
                      {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
                    </Badge>
                    <Link href={link} className="text-sm font-semibold text-accent hover:underline">
                      View
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Addresses */}
        <section className="rounded-2xl border border-line bg-raised p-4">
          <h2 className="font-display text-lg font-bold text-ink">Saved addresses</h2>
          <p className="mt-0.5 text-xs text-ink-3">
            Used to pre-fill checkout on this account.
          </p>
          <div className="mt-3">
            <AddressManager
              initial={myAddresses.map((a): AccountAddress => ({
                id: a.id,
                label: a.label,
                line1: a.line1,
                line2: a.line2,
                city: a.city,
                state: a.state,
                zone: a.zone,
                phone: a.phone,
                isDefault: a.isDefault,
              }))}
            />
          </div>
        </section>

        {/* Warranty records */}
        <section className="rounded-2xl border border-line bg-raised p-4">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
            Warranty records
          </h2>
          {warrantyRecords.length === 0 ? (
            <p className="mt-2 text-sm text-ink-2">
              Warranty cards for gadgets you buy will be listed here.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {warrantyRecords.map((record, index) => (
                <li
                  key={`${record.orderNumber}-${record.id ?? index}`}
                  className="rounded-xl bg-sunken px-3 py-2.5 text-sm"
                >
                  <p className="font-semibold text-ink">{record.itemName ?? "Gadget"}</p>
                  <p className="mt-0.5 text-xs text-ink-2">
                    {record.months} months · <span className="font-mono">{record.id}</span>
                    {record.expiresAt
                      ? ` · until ${new Date(record.expiresAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}`
                      : ""}
                  </p>
                  <Link
                    href={`/order/${record.orderNumber}?email=${encodeURIComponent(record.orderEmail)}`}
                    className="mt-1 inline-block text-xs font-semibold text-accent hover:underline"
                  >
                    View order {record.orderNumber}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Notifications */}
      <section className="rounded-2xl border border-line bg-raised p-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
          <Bell className="h-4 w-4 text-accent" aria-hidden />
          Notifications
        </h2>
        <p className="mt-0.5 text-sm text-ink-2">
          Get push alerts for order updates, price drops, back-in-stock items and
          flash sales. You can turn them off at any time.
        </p>
        <div className="mt-3">
          <PushToggle />
        </div>
      </section>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  label,
  hint,
}: {
  href: string;
  icon: typeof Heart;
  label: string;
  hint: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex h-full flex-col gap-1 rounded-2xl border border-line bg-raised p-3 transition hover:border-accent"
      >
        <Icon className="h-4 w-4 text-accent" aria-hidden />
        <span className="text-sm font-bold text-ink">{label}</span>
        <span className="text-xs text-ink-3">{hint}</span>
      </Link>
    </li>
  );
}
