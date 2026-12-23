import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { Badge } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { SaveButton } from "@/components/product/save-button";
import { conditionLabel } from "@/lib/utils";
import type { ProductCardData, ProductCondition } from "@/lib/catalogue";

const conditionTone: Record<ProductCondition, "success" | "warning" | "neutral"> = {
  new: "success",
  uk_used: "warning",
  open_box: "neutral",
  refurbished: "neutral",
};

export function ProductCard({
  product,
  imageSizes = "(max-width: 640px) 55vw, (max-width: 1200px) 25vw, 240px",
}: {
  product: ProductCardData;
  imageSizes?: string;
}) {
  const firstImage = product.images[0];
  const outOfStock = product.stock <= 0;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-raised shadow-card transition hover:border-accent hover:shadow-lift">
      <Link
        href={`/product/${product.slug}`}
        className="flex h-full flex-col rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <div className="relative aspect-square overflow-hidden bg-sunken">
          {firstImage && (
            <Image
              src={firstImage.url}
              alt={firstImage.alt ?? product.name}
              fill
              sizes={imageSizes}
              className="object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          )}
          <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
            <Badge tone={conditionTone[product.condition]}>
              {conditionLabel(product.condition)}
            </Badge>
            {outOfStock && <Badge tone="danger">Sold out</Badge>}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-1 p-3">
          <p className="text-[0.68rem] font-bold uppercase tracking-wider text-ink-3">
            {product.brand}
          </p>
          <h3 className="line-clamp-2 min-h-[2.5em] font-display text-sm font-bold leading-snug text-ink">
            {product.name}
          </h3>
          <div className="flex items-center gap-1 text-xs text-ink-3">
            {product.reviewCount > 0 ? (
              <>
                <Star
                  className="h-3.5 w-3.5 fill-warning text-warning"
                  aria-hidden
                />
                <span className="tnum font-semibold text-ink-2">
                  {product.rating.toFixed(1)}
                </span>
                <span>({product.reviewCount})</span>
              </>
            ) : (
              <span className="tnum">{product.soldCount} sold</span>
            )}
          </div>
          <div className="mt-auto pt-1.5">
            <Price price={product.price} compareAt={product.compareAtPrice} size="sm" />
          </div>
        </div>
      </Link>

      <SaveButton product={product} className="absolute right-2 top-2" />
    </article>
  );
}
