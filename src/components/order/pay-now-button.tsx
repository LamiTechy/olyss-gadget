"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { naira } from "@/lib/utils";

/** Restarts Paystack payment for an unpaid order from the order page. */
export function PayNowButton({
  orderNumber,
  email,
  total,
}: {
  orderNumber: string;
  email: string;
  total: number;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, email }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        redirectUrl?: string;
      } | null;

      if (!res.ok || !data?.ok || !data.redirectUrl) {
        setError(data?.error ?? "We could not start payment. Please try again.");
        setBusy(false);
        return;
      }
      window.location.href = data.redirectUrl;
    } catch {
      setError("Network problem. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <div className="print:hidden">
      <Button onClick={pay} loading={busy} disabled={busy}>
        <CreditCard className="h-4 w-4" aria-hidden />
        {busy ? "Starting payment…" : `Complete payment · ${naira(total)}`}
      </Button>
      {error && (
        <p
          role="alert"
          className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-xs font-semibold text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}
