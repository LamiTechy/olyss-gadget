"use client";

import { useEffect, useState } from "react";
import { Tag, X } from "lucide-react";
import { useCart } from "@/lib/store/cart";
import { useHydrated } from "@/lib/store/hydrated";
import { naira } from "@/lib/utils";

/** Promo code field for the cart — validates against the server. */
export function PromoBox({ subtotal }: { subtotal: number }) {
  const hydrated = useHydrated();
  const promoCode = useCart((s) => s.promoCode);
  const promoDiscount = useCart((s) => s.promoDiscount);
  const applyPromo = useCart((s) => s.applyPromo);

  const [code, setCode] = useState(promoCode ?? "");
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // Keep the stored discount honest when the basket changes.
  useEffect(() => {
    if (!hydrated || !promoCode || subtotal <= 0) return;
    let cancelled = false;
    fetch("/api/promo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: promoCode, subtotal }),
    })
      .then((res) => res.json())
      .then((data: { ok: boolean; code?: string; discount?: number; error?: string }) => {
        if (cancelled) return;
        if (data.ok && data.code != null && data.discount != null) {
          if (data.discount !== promoDiscount) applyPromo(data.code, data.discount);
        } else {
          applyPromo(null, 0);
          setCode("");
          setMessage({ tone: "error", text: data.error ?? "Promo code no longer applies" });
        }
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, [hydrated, promoCode, promoDiscount, subtotal, applyPromo]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    if (!code.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        code?: string;
        discount?: number;
        label?: string;
        error?: string;
      };
      if (data.ok && data.code != null && data.discount != null) {
        applyPromo(data.code, data.discount);
        setCode(data.code);
        setMessage({
          tone: "success",
          text: `${data.code} applied — ${data.label ?? "discount"} (−${naira(data.discount)})`,
        });
      } else {
        setMessage({ tone: "error", text: data.error ?? "That promo code is not valid" });
      }
    } catch {
      setMessage({ tone: "error", text: "Could not check that code. Try again." });
    } finally {
      setLoading(false);
    }
  }

  if (!hydrated) return null;

  return (
    <div className="rounded-2xl border border-line bg-raised p-4">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-2">
        <Tag className="h-3.5 w-3.5 text-accent" aria-hidden />
        Promo code
      </p>
      {promoCode ? (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-success-soft px-3 py-2">
          <span className="text-sm font-bold text-success">
            {promoCode} · −{naira(promoDiscount)}
          </span>
          <button
            type="button"
            aria-label={`Remove promo code ${promoCode}`}
            onClick={() => {
              applyPromo(null, 0);
              setCode("");
              setMessage(null);
            }}
            className="rounded-md p-1 text-success transition hover:bg-white/40"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-2 flex gap-2">
          <label className="sr-only" htmlFor="promo-code">
            Promo code
          </label>
          <input
            id="promo-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. WELCOME10"
            autoComplete="off"
            maxLength={30}
            className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm font-semibold uppercase tracking-wide text-ink placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="h-10 rounded-xl bg-inverse px-4 text-sm font-bold text-ink-inverse transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Checking…" : "Apply"}
          </button>
        </form>
      )}
      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={
            message.tone === "error"
              ? "mt-2 text-xs font-semibold text-danger"
              : "mt-2 text-xs font-semibold text-success"
          }
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
