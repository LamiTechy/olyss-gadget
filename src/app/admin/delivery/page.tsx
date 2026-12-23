import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { asc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { getDb } from "@/db";
import { deliveryZones } from "@/db/schema";
import { saveDeliveryZone } from "@/app/admin/actions";
import {
  AdminNotice,
  Panel,
  pickParam,
  smallInputClass,
  smallLabelClass,
  submitClass,
} from "@/components/admin/ui";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/site";
import { naira } from "@/lib/utils";

export const metadata: Metadata = { title: "Delivery zones" };

type Search = Record<string, string | string[] | undefined>;

export default function AdminDeliveryPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <Zones searchParams={searchParams} />
    </Suspense>
  );
}

type ZoneRow = {
  id: string;
  name: string;
  fee: number;
  eta: string;
  cutoff: string | null;
  cod: boolean;
  active: boolean;
  position: number;
};

function ZoneFields({ zone }: { zone?: ZoneRow }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="lg:col-span-2">
        <span className={smallLabelClass}>Zone name *</span>
        <input name="name" required defaultValue={zone?.name ?? ""} className={`${smallInputClass} mt-1`} placeholder="e.g. Mainland Lagos" />
      </label>
      <label>
        <span className={smallLabelClass}>Delivery fee (₦) *</span>
        <input name="fee" type="number" min={0} required defaultValue={zone?.fee ?? 0} className={`${smallInputClass} tnum mt-1`} />
      </label>
      <label>
        <span className={smallLabelClass}>ETA</span>
        <input name="eta" defaultValue={zone?.eta ?? ""} className={`${smallInputClass} mt-1`} placeholder="e.g. 1 – 2 days" />
      </label>
      <label>
        <span className={smallLabelClass}>Cutoff note</span>
        <input name="cutoff" defaultValue={zone?.cutoff ?? ""} className={`${smallInputClass} mt-1`} placeholder="e.g. Order before 2pm" />
      </label>
      <label>
        <span className={smallLabelClass}>Position</span>
        <input name="position" type="number" defaultValue={zone?.position ?? 0} className={`${smallInputClass} tnum mt-1`} />
      </label>
      <label className="flex items-end gap-2 pb-2">
        <input type="checkbox" name="cod" defaultChecked={zone?.cod ?? false} className="h-4 w-4 accent-[var(--accent)]" />
        <span className="text-sm font-semibold text-ink">Pay on delivery</span>
      </label>
      <label className="flex items-end gap-2 pb-2">
        <input type="checkbox" name="active" defaultChecked={zone?.active ?? true} className="h-4 w-4 accent-[var(--accent)]" />
        <span className="text-sm font-semibold text-ink">Active</span>
      </label>
    </div>
  );
}

async function Zones({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const db = await getDb();
  const rows = await db
    .select()
    .from(deliveryZones)
    .orderBy(asc(deliveryZones.position), asc(deliveryZones.name));

  return (
    <div className="space-y-4">
      <AdminNotice ok={pickParam(sp, "ok") || undefined} error={pickParam(sp, "error") || undefined} />

      <Panel
        title="Delivery zones"
        description={`Delivery is free on orders from ${naira(FREE_DELIVERY_THRESHOLD)} unless the zone fee is zero. Choose the pay-on-delivery flag per zone.`}
      >
        <div className="space-y-3">
          {rows.map((zone) => (
            <details key={zone.id} className="rounded-xl border border-line bg-surface p-3">
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                <span>
                  <span className="block font-semibold text-ink">{zone.name}</span>
                  <span className="text-xs text-ink-3">
                    {zone.fee === 0 ? "Free" : naira(zone.fee)} · {zone.eta}
                    {zone.cutoff ? ` · ${zone.cutoff}` : ""}
                  </span>
                </span>
                <span className="flex items-center gap-1.5">
                  {zone.cod && <Badge tone="accent">Pay on delivery</Badge>}
                  {zone.active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Hidden</Badge>}
                </span>
              </summary>
              <div className="mt-3 border-t border-line pt-3">
                <form action={saveDeliveryZone} className="space-y-3">
                  <input type="hidden" name="id" value={zone.id} />
                  <ZoneFields zone={zone} />
                  <button type="submit" className={submitClass}>Save zone</button>
                </form>
              </div>
            </details>
          ))}
          {rows.length === 0 && <p className="text-sm text-ink-3">No delivery zones yet.</p>}
        </div>
      </Panel>

      <Panel title="Add delivery zone">
        <form action={saveDeliveryZone} className="space-y-3">
          <ZoneFields />
          <button type="submit" className={submitClass}>
            <Plus className="h-4 w-4" aria-hidden />
            Add zone
          </button>
        </form>
      </Panel>
    </div>
  );
}
