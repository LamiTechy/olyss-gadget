"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useReducer, useSyncExternalStore } from "react";
import { Clock, X } from "lucide-react";

type Pending = {
  orderNumber?: string;
  email?: string;
  reference?: string;
  at?: number;
};

const KEY = "olyss-pending-payment";
const TTL_MS = 30 * 60 * 1000;

const subscribe = () => () => {};

function readRaw(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function parseRaw(raw: string): Pending | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Pending;
    return data.orderNumber ? data : null;
  } catch {
    return null;
  }
}

/**
 * Shown when the shopper comes back to the site while an online payment is
 * still unconfirmed (e.g. Paystack did not redirect them back). One click
 * runs the verification and lands on the receipt.
 */
export function PendingPaymentBanner() {
  const pathname = usePathname();
  const raw = useSyncExternalStore(subscribe, readRaw, () => "");
  const [, forceRender] = useReducer((n: number) => n + 1, 0);
  const pending = parseRaw(raw);

  // Expire the flag once its TTL passes (Date.now lives in the effect, not
  // in render, so the purity rules stay happy).
  useEffect(() => {
    if (!raw) return;
    let at = 0;
    try {
      at = (JSON.parse(raw) as Pending).at ?? 0;
    } catch {
      return;
    }
    const remaining = TTL_MS - (Date.now() - at);
    if (remaining <= 0) {
      sessionStorage.removeItem(KEY);
      forceRender();
      return;
    }
    const timer = setTimeout(() => {
      sessionStorage.removeItem(KEY);
      forceRender();
    }, remaining);
    return () => clearTimeout(timer);
  }, [raw]);

  if (!pending) return null;
  if (pathname.startsWith("/order/") || pathname.startsWith("/checkout")) return null;

  const target = pending.reference
    ? `/checkout/verify?reference=${encodeURIComponent(pending.reference)}`
    : `/order/${encodeURIComponent(pending.orderNumber!)}?email=${encodeURIComponent(pending.email ?? "")}`;

  return (
    <div
      role="status"
      className="border-b border-warning/30 bg-warning-soft px-4 py-2.5"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-sm">
        <p className="flex items-center gap-2 font-medium text-ink">
          <Clock className="h-4 w-4 shrink-0 text-warning" aria-hidden />
          Payment for order {pending.orderNumber} is not confirmed yet.
        </p>
        <span className="flex items-center gap-2">
          <Link
            href={target}
            className="inline-flex h-9 items-center rounded-xl bg-accent px-4 text-xs font-bold text-accent-contrast transition hover:bg-accent-strong"
          >
            {pending.reference ? "Confirm payment" : "Finish payment"}
          </Link>
          <button
            type="button"
            aria-label="Dismiss payment notice"
            onClick={() => {
              sessionStorage.removeItem(KEY);
              forceRender();
            }}
            className="grid h-9 w-9 place-items-center rounded-xl text-ink-2 transition hover:bg-warning/10 hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </span>
      </div>
    </div>
  );
}
