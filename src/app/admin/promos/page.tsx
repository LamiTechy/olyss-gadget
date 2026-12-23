import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { desc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { getDb } from "@/db";
import { promoCodes } from "@/db/schema";
import { deletePromo, savePromo } from "@/app/admin/actions";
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
import { naira } from "@/lib/utils";

export const metadata: Metadata = { title: "Promo codes" };

type Search = Record<string, string | string[] | undefined>;

function toLocalInput(date: Date | null) {
  if (!date) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function AdminPromosPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <Promos searchParams={searchParams} />
    </Suspense>
  );
}

type PromoRow = {
  id: string;
  code: string;
  percentOff: number | null;
  amountOff: number | null;
  minSpend: number;
  maxDiscount: number | null;
  active: boolean;
  usageLimit: number | null;
  usedCount: number;
  expiresAt: Date | null;
};

function PromoFields({ promo }: { promo?: PromoRow }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label>
        <span className={smallLabelClass}>Code *</span>
        <input name="code" required defaultValue={promo?.code ?? ""} className={`${smallInputClass} mt-1 font-mono uppercase`} placeholder="WELCOME10" />
      </label>
      <label>
        <span className={smallLabelClass}>Percent off (%)</span>
        <input name="percentOff" type="number" min={0} max={90} defaultValue={promo?.percentOff ?? ""} className={`${smallInputClass} tnum mt-1`} placeholder="e.g. 10" />
      </label>
      <label>
        <span className={smallLabelClass}>Or amount off (₦)</span>
        <input name="amountOff" type="number" min={0} defaultValue={promo?.amountOff ?? ""} className={`${smallInputClass} tnum mt-1`} placeholder="e.g. 5000" />
      </label>
      <label>
        <span className={smallLabelClass}>Minimum spend (₦)</span>
        <input name="minSpend" type="number" min={0} defaultValue={promo?.minSpend ?? 0} className={`${smallInputClass} tnum mt-1`} />
      </label>
      <label>
        <span className={smallLabelClass}>Max discount (₦, percent codes)</span>
        <input name="maxDiscount" type="number" min={0} defaultValue={promo?.maxDiscount ?? ""} className={`${smallInputClass} tnum mt-1`} placeholder="Optional" />
      </label>
      <label>
        <span className={smallLabelClass}>Usage limit</span>
        <input name="usageLimit" type="number" min={0} defaultValue={promo?.usageLimit ?? ""} className={`${smallInputClass} tnum mt-1`} placeholder="Unlimited" />
      </label>
      <label>
        <span className={smallLabelClass}>Expires</span>
        <input name="expiresAt" type="datetime-local" defaultValue={toLocalInput(promo?.expiresAt ?? null)} className={`${smallInputClass} mt-1`} />
      </label>
      <label className="flex items-end gap-2 pb-2">
        <input type="checkbox" name="active" defaultChecked={promo?.active ?? true} className="h-4 w-4 accent-[var(--accent)]" />
        <span className="text-sm font-semibold text-ink">Active</span>
      </label>
    </div>
  );
}

async function Promos({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const db = await getDb();
  const rows = await db
    .select()
    .from(promoCodes)
    .orderBy(desc(promoCodes.createdAt));

  return (
    <div className="space-y-4">
      <AdminNotice ok={pickParam(sp, "ok") || undefined} error={pickParam(sp, "error") || undefined} />

      <Panel
        title="Promo codes"
        description="Codes are checked against the cart API and again inside the checkout transaction."
      >
        <div className="space-y-3">
          {rows.map((promo) => {
            // eslint-disable-next-line react-hooks/purity -- request-time admin view: expiry is judged against the current clock
            const expired = promo.expiresAt ? promo.expiresAt.getTime() < Date.now() : false;
            const usedUp = promo.usageLimit != null && promo.usedCount >= promo.usageLimit;
            return (
              <details key={promo.id} className="rounded-xl border border-line bg-surface p-3">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-ink">{promo.code}</span>
                    <span className="text-xs text-ink-2">
                      {promo.percentOff
                        ? `${promo.percentOff}% off${promo.maxDiscount ? ` up to ${naira(promo.maxDiscount)}` : ""}`
                        : `${naira(promo.amountOff ?? 0)} off`}
                      {promo.minSpend > 0 ? ` · min ${naira(promo.minSpend)}` : ""}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="tnum text-ink-3">
                      {promo.usedCount}
                      {promo.usageLimit != null ? ` / ${promo.usageLimit}` : ""} used
                    </span>
                    {!promo.active && <Badge tone="neutral">Inactive</Badge>}
                    {expired && <Badge tone="danger">Expired</Badge>}
                    {usedUp && <Badge tone="warning">Used up</Badge>}
                    {promo.active && !expired && !usedUp && <Badge tone="success">Live</Badge>}
                  </span>
                </summary>
                <div className="mt-3 border-t border-line pt-3">
                  <form action={savePromo} className="space-y-3">
                    <input type="hidden" name="id" value={promo.id} />
                    <PromoFields promo={promo} />
                    <button type="submit" className={submitClass}>Save promo</button>
                  </form>
                  <form action={deletePromo} className="mt-2">
                    <input type="hidden" name="id" value={promo.id} />
                    <button type="submit" className={dangerBtnClass}>Delete promo</button>
                  </form>
                </div>
              </details>
            );
          })}
          {rows.length === 0 && <p className="text-sm text-ink-3">No promo codes yet.</p>}
        </div>
      </Panel>

      <Panel title="Add promo code">
        <form action={savePromo} className="space-y-3">
          <PromoFields />
          <button type="submit" className={submitClass}>
            <Plus className="h-4 w-4" aria-hidden />
            Create promo
          </button>
        </form>
      </Panel>
    </div>
  );
}
