import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { asc, desc } from "drizzle-orm";
import { BellRing, Plus } from "lucide-react";
import { getDb } from "@/db";
import { flashSales, products } from "@/db/schema";
import { deleteFlashSale, saveFlashSale, sendFlashPush } from "@/app/admin/actions";
import {
  AdminNotice,
  Panel,
  dangerBtnClass,
  pickParam,
  smallInputClass,
  smallLabelClass,
  submitClass,
} from "@/components/admin/ui";
import { Badge } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Flash sales" };

type Search = Record<string, string | string[] | undefined>;

function toLocalInput(date: Date | null) {
  if (!date) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function AdminFlashSalesPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <FlashSalesAdmin searchParams={searchParams} />
    </Suspense>
  );
}

type FlashRow = {
  id: string;
  title: string;
  subtitle: string | null;
  productIds: string[] | null;
  percentOff: number | null;
  startsAt: Date;
  endsAt: Date;
  active: boolean;
  position: number;
};

function FlashFields({
  sale,
  defaults,
}: {
  sale?: FlashRow;
  defaults?: { startsAt: string; endsAt: string };
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label>
        <span className={smallLabelClass}>Title *</span>
        <input name="title" required defaultValue={sale?.title ?? ""} className={`${smallInputClass} mt-1`} placeholder="Weekend flash sale" />
      </label>
      <label>
        <span className={smallLabelClass}>Subtitle</span>
        <input name="subtitle" defaultValue={sale?.subtitle ?? ""} className={`${smallInputClass} mt-1`} placeholder="Up to 15% off for 48 hours" />
      </label>
      <label>
        <span className={smallLabelClass}>Percent off (%)</span>
        <input name="percentOff" type="number" min={0} max={80} defaultValue={sale?.percentOff ?? 10} className={`${smallInputClass} tnum mt-1`} />
      </label>
      <label>
        <span className={smallLabelClass}>Position</span>
        <input name="position" type="number" defaultValue={sale?.position ?? 0} className={`${smallInputClass} tnum mt-1`} />
      </label>
      <label>
        <span className={smallLabelClass}>Starts</span>
        <input name="startsAt" type="datetime-local" defaultValue={toLocalInput(sale?.startsAt ?? null) || defaults?.startsAt || ""} className={`${smallInputClass} mt-1`} />
      </label>
      <label>
        <span className={smallLabelClass}>Ends</span>
        <input name="endsAt" type="datetime-local" defaultValue={toLocalInput(sale?.endsAt ?? null) || defaults?.endsAt || ""} className={`${smallInputClass} mt-1`} />
      </label>
      <label className="sm:col-span-2">
        <span className={smallLabelClass}>Product IDs / slugs (one per line)</span>
        <textarea
          name="productIds"
          rows={3}
          defaultValue={(sale?.productIds ?? []).join("\n")}
          className={`${smallInputClass} mt-1 h-auto py-2 font-mono text-xs`}
          placeholder={"apple-iphone-15-pro-max\nsamsung-galaxy-s24-ultra"}
        />
      </label>
      <label className="flex items-center gap-2 sm:col-span-2">
        <input type="checkbox" name="active" defaultChecked={sale?.active ?? true} className="h-4 w-4 accent-[var(--accent)]" />
        <span className="text-sm font-semibold text-ink">Active (visible in the shop during the window)</span>
      </label>
    </div>
  );
}

async function FlashSalesAdmin({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const db = await getDb();
  const [rows, productRows] = await Promise.all([
    db.select().from(flashSales).orderBy(asc(flashSales.position), desc(flashSales.startsAt)),
    db.select({ id: products.id, name: products.name, price: products.price }).from(products).orderBy(asc(products.name)),
  ]);

  const nameById = new Map(productRows.map((p) => [p.id, p.price]));
  const names = new Map(productRows.map((p) => [p.id, p.name]));
  // eslint-disable-next-line react-hooks/purity -- request-time admin view: sale windows are judged against the current clock
  const now = Date.now();
  const pad = (n: number) => String(n).padStart(2, "0");
  const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const defaults = {
    startsAt: fmt(new Date()),
    endsAt: fmt(new Date(now + 2 * 24 * 60 * 60 * 1000)),
  };

  return (
    <div className="space-y-4">
      <AdminNotice ok={pickParam(sp, "ok") || undefined} error={pickParam(sp, "error") || undefined} />

      <Panel
        title="Flash sales"
        description="Timed sales shown on the Deals page and shop banner. Prices are discounted by the percent set here during the window."
      >
        <div className="space-y-3">
          {rows.map((sale) => {
            const live = sale.active && sale.startsAt.getTime() <= now && sale.endsAt.getTime() >= now;
            const ended = sale.endsAt.getTime() < now;
            const ids = sale.productIds ?? [];
            return (
              <details key={sale.id} className="rounded-xl border border-line bg-surface p-3">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="block font-semibold text-ink">{sale.title}</span>
                    <span className="text-xs text-ink-3">
                      {sale.percentOff ?? 0}% off · {ids.length} products ·{" "}
                      {sale.startsAt.toLocaleString("en-NG")} → {sale.endsAt.toLocaleString("en-NG")}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    {live && <Badge tone="success">Live now</Badge>}
                    {!sale.active && <Badge tone="neutral">Paused</Badge>}
                    {sale.active && ended && <Badge tone="danger">Ended</Badge>}
                    {sale.active && !ended && !live && <Badge tone="warning">Scheduled</Badge>}
                  </span>
                </summary>
                {ids.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {ids.map((id) => (
                      <li key={id} className="rounded-md bg-chip px-2 py-0.5 text-xs text-ink-2">
                        {names.get(id) ?? id}
                        {nameById.has(id) ? ` · ₦${((nameById.get(id) ?? 0) * (1 - (sale.percentOff ?? 0) / 100)).toLocaleString("en-NG")}` : " (missing)"}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 border-t border-line pt-3">
                  <form action={saveFlashSale} className="space-y-3">
                    <input type="hidden" name="id" value={sale.id} />
                    <FlashFields sale={{ ...sale, productIds: ids }} />
                    <button type="submit" className={submitClass}>Save flash sale</button>
                  </form>
                  <form action={deleteFlashSale} className="mt-2">
                    <input type="hidden" name="id" value={sale.id} />
                    <button type="submit" className={dangerBtnClass}>Delete flash sale</button>
                  </form>
                </div>
              </details>
            );
          })}
          {rows.length === 0 && <p className="text-sm text-ink-3">No flash sales yet.</p>}
        </div>
      </Panel>

      <Panel title="Create flash sale">
        <form action={saveFlashSale} className="space-y-3">
          <FlashFields defaults={defaults} />
          <button type="submit" className={submitClass}>
            <Plus className="h-4 w-4" aria-hidden />
            Create flash sale
          </button>
        </form>
      </Panel>

      <Panel
        title="Send a push notification"
        description="Broadcast to everyone who enabled notifications. Requires VAPID keys and at least one subscriber."
      >
        <form action={sendFlashPush} className="grid gap-3 sm:grid-cols-2">
          <label>
            <span className={smallLabelClass}>Title</span>
            <input name="title" defaultValue="Flash sale at Olyss" maxLength={80} className={`${smallInputClass} mt-1`} />
          </label>
          <label>
            <span className={smallLabelClass}>Message *</span>
            <input name="body" required maxLength={180} placeholder="Up to 15% off phones and audio — ends Sunday." className={`${smallInputClass} mt-1`} />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className={submitClass}>
              <BellRing className="h-4 w-4" aria-hidden />
              Send push
            </button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
