import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff, Heart, Home, ShoppingBag } from "lucide-react";
import { OlyssSymbol } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: "You're offline",
  robots: { index: false, follow: false },
};

/** Branded offline fallback served by the service worker. */
export default function OfflinePage() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center px-4 pb-16 pt-16 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-inverse text-ink-inverse">
        <OlyssSymbol className="h-8 w-8" />
      </span>
      <WifiOff className="mt-6 h-8 w-8 text-ink-3" aria-hidden />
      <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink">
        You&apos;re offline
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-2">
        No network right now. Your saved gadgets and pages you viewed before are
        still available. We&apos;ll reconnect automatically when you&apos;re back
        online.
      </p>

      <div className="mt-6 grid w-full grid-cols-1 gap-2 sm:grid-cols-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-raised text-sm font-semibold text-ink transition hover:bg-sunken"
        >
          <Home className="h-4 w-4" aria-hidden />
          Home
        </Link>
        <Link
          href="/wishlist"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-raised text-sm font-semibold text-ink transition hover:bg-sunken"
        >
          <Heart className="h-4 w-4" aria-hidden />
          Wishlist
        </Link>
        <Link
          href="/shop"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent text-sm font-bold text-accent-contrast transition hover:bg-accent-strong"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden />
          Shop
        </Link>
      </div>
      <p className="mt-4 text-xs text-ink-3">
        Tip: pages you opened before going offline (including saved products) stay
        cached in the app.
      </p>
    </div>
  );
}
