"use client";

import { useEffect } from "react";
import { useHydrated } from "@/lib/store/hydrated";
import { useWishlist } from "@/lib/store/saved";
import type { ProductSummary } from "@/lib/catalogue";

/**
 * Syncs the local wishlist with the signed-in account: local items are pushed
 * to the server, server items are merged back in, and they stay available
 * offline on this device.
 */
export function WishlistSync({ signedIn }: { signedIn: boolean }) {
  const hydrated = useHydrated();
  const items = useWishlist((s) => s.items);
  const importMany = useWishlist((s) => s.importMany);

  const localKey = items.map((i) => i.productId).sort().join(",");

  useEffect(() => {
    if (!hydrated || !signedIn) return;
    let cancelled = false;

    async function sync() {
      try {
        const local = useWishlist.getState().items.map((i) => i.productId);
        const serverRes = await fetch("/api/wishlist");
        const serverData = (await serverRes.json().catch(() => null)) as { slugs?: string[] } | null;
        const serverSlugs = serverData?.slugs ?? [];
        const union = [...new Set([...local, ...serverSlugs])];
        if (union.length === 0) return;

        const postRes = await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slugs: local }),
        });
        if (!postRes.ok) return;

        const missingLocal = serverSlugs.filter((s) => !local.includes(s));
        if (missingLocal.length === 0) return;

        const productsRes = await fetch(
          `/api/products?slugs=${encodeURIComponent(missingLocal.join(","))}`
        );
        const productsData = (await productsRes.json().catch(() => null)) as {
          items?: ProductSummary[];
        } | null;
        if (cancelled) return;
        const incoming = (productsData?.items ?? []).map((p) => ({
          productId: p.id,
          slug: p.slug,
          name: p.name,
          brand: p.brand,
          image: p.images[0]?.url ?? "/icon-192.png",
          price: p.price,
          compareAtPrice: p.compareAtPrice,
        }));
        if (incoming.length > 0) importMany(incoming);
      } catch {
        /* offline or signed out — local wishlist still works */
      }
    }

    void sync();
    return () => {
      cancelled = true;
    };
  }, [hydrated, signedIn, importMany, localKey]);

  return null;
}
