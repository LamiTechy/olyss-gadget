import type { Metadata } from "next";
import { Suspense } from "react";
import { eq, and } from "drizzle-orm";
import { io } from "next/cache";
import { getDb } from "@/db";
import { addresses } from "@/db/schema";
import { CheckoutFlow, type CheckoutDefaults } from "@/components/checkout/checkout-flow";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/auth-helpers";
import { listDeliveryZones } from "@/lib/orders";
import { paystackConfigured } from "@/lib/paystack";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Complete your Olyss Gadget order — delivery across Nigeria, Paystack payments and pay on delivery in selected Lagos areas.",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12">
      <header className="mt-4">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          Checkout
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-2">
          Four quick steps. Payment is secure and delivery is tracked.
        </p>
      </header>

      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutLoader />
      </Suspense>
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div aria-hidden className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Skeleton className="h-96 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

async function CheckoutLoader() {
  await io();
  const user = await getSessionUser();
  const zones = await listDeliveryZones();

  const defaults: CheckoutDefaults = {
    name: user?.name ?? "",
    email: user?.email ?? "",
  };

  if (user) {
    const db = await getDb();
    const [addr] = await db
      .select()
      .from(addresses)
      .where(and(eq(addresses.userId, user.id), eq(addresses.isDefault, true)))
      .limit(1);
    const fallback = addr
      ? null
      : (
          await db
            .select()
            .from(addresses)
            .where(eq(addresses.userId, user.id))
            .limit(1)
        )[0];
    const picked = addr ?? fallback;
    if (picked) {
      defaults.address = [picked.line1, picked.line2, picked.city, picked.state]
        .filter(Boolean)
        .join(", ");
      defaults.zoneId = picked.zone ?? undefined;
      if (picked.phone) defaults.phone = picked.phone;
    }
  }

  return (
    <CheckoutFlow
      zones={zones.map((z) => ({
        id: z.id,
        name: z.name,
        fee: z.fee,
        eta: z.eta,
        cutoff: z.cutoff,
        cod: z.cod,
      }))}
      defaults={defaults}
      signedIn={Boolean(user)}
      paystackReady={paystackConfigured}
    />
  );
}
