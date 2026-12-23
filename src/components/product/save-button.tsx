"use client";

import { Heart } from "lucide-react";
import { useHydrated } from "@/lib/store/hydrated";
import { useUI } from "@/lib/store/ui";
import { useWishlist } from "@/lib/store/saved";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "@/lib/catalogue";

export function SaveButton({
  product,
  className,
}: {
  product: ProductCardData;
  className?: string;
}) {
  const hydrated = useHydrated();
  const saved = useWishlist((s) => s.items.some((i) => i.productId === product.id));
  const toggle = useWishlist((s) => s.toggle);
  const toast = useUI((s) => s.toast);
  const active = hydrated && saved;

  return (
    <button
      type="button"
      aria-label={active ? "Remove from wishlist" : "Save to wishlist"}
      aria-pressed={active}
      onClick={() => {
        const added = toggle({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          brand: product.brand,
          image: product.images[0]?.url ?? "/icon-192.png",
          price: product.price,
          compareAtPrice: product.compareAtPrice,
        });
        toast({
          message: added ? "Saved to wishlist" : "Removed from wishlist",
          tone: added ? "success" : undefined,
        });
      }}
      className={cn(
        "grid h-9 w-9 place-items-center rounded-full border border-line bg-sunken/90 text-ink-2 backdrop-blur transition hover:text-ink active:scale-95",
        active && "border-deal/40 bg-deal/10 text-deal",
        className
      )}
    >
      <Heart className={cn("h-4 w-4", active && "fill-current")} aria-hidden />
    </button>
  );
}
