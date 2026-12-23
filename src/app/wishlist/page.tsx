import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { WishlistView } from "@/components/wishlist/wishlist-view";
import { WishlistSync } from "@/components/wishlist/wishlist-sync";
import { getSessionUser } from "@/lib/auth-helpers";
import { naming } from "@/lib/site";

export const metadata: Metadata = {
  title: naming.wishlistLong,
  description:
    "Your saved gadgets at Olyss Gadget — with price-drop flags while you wait.",
  alternates: { canonical: "/wishlist" },
};

export default function WishlistPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12">
      <header className="mt-4">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {naming.wishlistLong}
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-2">
          Gadgets you saved for later — we flag price drops while you wait.
        </p>
      </header>

      <Suspense fallback={null}>
        <WishlistAccountSync />
      </Suspense>
      <WishlistView />
    </div>
  );
}

async function WishlistAccountSync() {
  await io();
  const user = await getSessionUser();
  if (!user) return null;
  return <WishlistSync signedIn />;
}
