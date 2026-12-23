import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { desc, inArray } from "drizzle-orm";
import { MessageCircle } from "lucide-react";
import { getDb } from "@/db";
import { instalmentRequests, products, tradeIns } from "@/db/schema";
import { replyInstalment, replyTradeIn } from "@/app/admin/actions";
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
import { conditionLabel, naira, whatsappLink } from "@/lib/utils";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Requests" };

type Search = Record<string, string | string[] | undefined>;

export default function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <Requests searchParams={searchParams} />
    </Suspense>
  );
}

const REQUEST_LABELS = {
  new: "New",
  reviewing: "Reviewing",
  replied: "Replied",
  closed: "Closed",
} as const;

const REQUEST_TONES = {
  new: "warning",
  reviewing: "accent",
  replied: "success",
  closed: "neutral",
} as const;

type RequestStatus = keyof typeof REQUEST_LABELS;

function StatusSelect({ value }: { value: string }) {
  return (
    <select
      name="status"
      defaultValue={value}
      className={`${smallInputClass} mt-1 cursor-pointer`}
    >
      {(Object.keys(REQUEST_LABELS) as RequestStatus[]).map((s) => (
        <option key={s} value={s}>
          {REQUEST_LABELS[s]}
        </option>
      ))}
    </select>
  );
}

async function Requests({ searchParams }: { searchParams: Promise<Search> }) {
  await io();
  const sp = await searchParams;
  const db = await getDb();

  const [tradeRows, instRows] = await Promise.all([
    db.select().from(tradeIns).orderBy(desc(tradeIns.createdAt)).limit(100),
    db
      .select()
      .from(instalmentRequests)
      .orderBy(desc(instalmentRequests.createdAt))
      .limit(100),
  ]);

  const wantedIds = [
    ...new Set(
      tradeRows.map((t) => t.wantsProductId).filter((v): v is string => Boolean(v))
    ),
  ];
  const wantedProducts = wantedIds.length
    ? await db
        .select({ id: products.id, name: products.name, slug: products.slug })
        .from(products)
        .where(inArray(products.id, wantedIds))
    : [];
  const wantedMap = new Map(wantedProducts.map((p) => [p.id, p]));

  const newCount =
    tradeRows.filter((t) => t.status === "new").length +
    instRows.filter((i) => i.status === "new").length;

  return (
    <div className="space-y-4">
      <AdminNotice
        ok={pickParam(sp, "ok") || undefined}
        error={pickParam(sp, "error") || undefined}
      />

      <Panel
        title="Trade-in & swap quotes"
        description={`${tradeRows.length} ${tradeRows.length === 1 ? "request" : "requests"} · quote an offer, set the status and the customer is messaged on WhatsApp.`}
      >
        <div className="space-y-3">
          {tradeRows.map((row) => {
            const photos = Array.isArray(row.photos)
              ? (row.photos as string[]).filter((u) => typeof u === "string")
              : [];
            const wanted = row.wantsProductId
              ? wantedMap.get(row.wantsProductId)
              : undefined;
            return (
              <details
                key={row.id}
                className="rounded-xl border border-line bg-surface p-3"
              >
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="block font-semibold text-ink">
                      {row.deviceModel}
                      {row.storage ? ` · ${row.storage}` : ""}
                    </span>
                    <span className="text-xs text-ink-2">
                      {row.name} · {row.phone} ·{" "}
                      <span className="tnum">
                        {new Date(row.createdAt).toLocaleDateString("en-NG", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 text-xs">
                    {row.offerAmount != null && (
                      <Badge tone="success">Offer {naira(row.offerAmount)}</Badge>
                    )}
                    <Badge tone={REQUEST_TONES[row.status]}>
                      {REQUEST_LABELS[row.status]}
                    </Badge>
                  </span>
                </summary>

                <div className="mt-3 space-y-3 border-t border-line pt-3 text-sm">
                  <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wide text-ink-3">
                        Condition
                      </dt>
                      <dd className="text-ink-2">{conditionLabel(row.condition)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wide text-ink-3">
                        WhatsApp
                      </dt>
                      <dd className="text-ink-2">{row.whatsapp || row.phone}</dd>
                    </div>
                    {wanted && (
                      <div className="sm:col-span-2">
                        <dt className="text-xs font-bold uppercase tracking-wide text-ink-3">
                          Wants to buy
                        </dt>
                        <dd>
                          <Link
                            href={`/admin/products/${wanted.id}`}
                            className="font-semibold text-accent hover:underline"
                          >
                            {wanted.name}
                          </Link>
                        </dd>
                      </div>
                    )}
                  </dl>

                  {row.description && (
                    <p className="rounded-lg bg-sunken px-3 py-2 text-ink-2">
                      {row.description}
                    </p>
                  )}

                  {photos.length > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {photos.map((url) => (
                        <li
                          key={url}
                          className="relative h-16 w-16 overflow-hidden rounded-lg bg-sunken"
                        >
                          <Image
                            src={url}
                            alt="Trade-in photo"
                            fill
                            sizes="64px"
                            unoptimized={!url.startsWith("/")}
                            className="object-cover"
                          />
                        </li>
                      ))}
                    </ul>
                  )}

                  <a
                    href={whatsappLink(
                      row.whatsapp || row.phone,
                      `Hi ${row.name}, about your ${row.deviceModel} trade-in with ${site.shortName}…`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-success-soft px-3 text-sm font-semibold text-success transition hover:brightness-95"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden />
                    Reply on WhatsApp
                  </a>

                  <form action={replyTradeIn} className="space-y-3">
                    <input type="hidden" name="id" value={row.id} />
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label>
                        <span className={smallLabelClass}>Status</span>
                        <StatusSelect value={row.status} />
                      </label>
                      <label>
                        <span className={smallLabelClass}>Offer (₦)</span>
                        <input
                          name="offerAmount"
                          type="number"
                          min={0}
                          defaultValue={row.offerAmount ?? ""}
                          className={`${smallInputClass} tnum mt-1`}
                          placeholder="e.g. 250000"
                        />
                      </label>
                    </div>
                    <label>
                      <span className={smallLabelClass}>
                        Reply (saved on the request)
                      </span>
                      <textarea
                        name="adminReply"
                        rows={3}
                        defaultValue={row.adminReply ?? ""}
                        className={`${smallInputClass} mt-1 h-auto py-2`}
                        placeholder="We can offer ₦X for your device — collect at our VI store or add it to a new order."
                      />
                    </label>
                    <button type="submit" className={submitClass}>
                      Save reply
                    </button>
                  </form>
                </div>
              </details>
            );
          })}
          {tradeRows.length === 0 && (
            <p className="text-sm text-ink-3">No trade-in requests yet.</p>
          )}
        </div>
      </Panel>

      <Panel
        title="Instalment plan requests"
        description={`${instRows.length} ${instRows.length === 1 ? "request" : "requests"} · reply with a plan and the customer follows up by phone or email.`}
      >
        <div className="space-y-3">
          {instRows.map((row) => (
            <details
              key={row.id}
              className="rounded-xl border border-line bg-surface p-3"
            >
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                <span>
                  <span className="block font-semibold text-ink">
                    {row.productName ?? "Product request"}
                  </span>
                  <span className="text-xs text-ink-2">
                    {row.name} · {row.phone}
                    {row.email ? ` · ${row.email}` : ""} ·{" "}
                    <span className="tnum">
                      {new Date(row.createdAt).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-1.5 text-xs">
                  {row.monthlyBudget != null && (
                    <Badge tone="accent">
                      {naira(row.monthlyBudget)}/mo · {row.durationMonths ?? "?"}{" "}
                      {row.durationMonths === 1 ? "month" : "months"}
                    </Badge>
                  )}
                  <Badge tone={REQUEST_TONES[row.status]}>
                    {REQUEST_LABELS[row.status]}
                  </Badge>
                </span>
              </summary>

              <div className="mt-3 space-y-3 border-t border-line pt-3">
                <form action={replyInstalment} className="space-y-3">
                  <input type="hidden" name="id" value={row.id} />
                  <label className="block sm:max-w-xs">
                    <span className={smallLabelClass}>Status</span>
                    <StatusSelect value={row.status} />
                  </label>
                  <label>
                    <span className={smallLabelClass}>Reply (saved on the request)</span>
                    <textarea
                      name="adminReply"
                      rows={3}
                      defaultValue={row.adminReply ?? ""}
                      className={`${smallInputClass} mt-1 h-auto py-2`}
                      placeholder="Here is how the plan works: 40% deposit, balance over 3 months…"
                    />
                  </label>
                  <button type="submit" className={submitClass}>
                    Save reply
                  </button>
                </form>
              </div>
            </details>
          ))}
          {instRows.length === 0 && (
            <p className="text-sm text-ink-3">No instalment requests yet.</p>
          )}
        </div>
      </Panel>

      {newCount > 0 && (
        <p className="text-xs text-ink-3">
          {newCount} new {newCount === 1 ? "request" : "requests"} — the overview
          badge clears as soon as you set them to Reviewing.
        </p>
      )}
    </div>
  );
}
