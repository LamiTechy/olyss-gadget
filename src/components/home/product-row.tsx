import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "@/lib/catalogue";

export function ProductRow({
  title,
  href,
  linkLabel = "See all",
  items,
  className,
}: {
  title?: string;
  href?: string;
  linkLabel?: string;
  items: ProductCardData[];
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <section className={cn("mt-8", className)}>
      {(title || href) && (
        <div className="mb-3 flex items-end justify-between gap-3">
          {title && (
            <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
          )}
          {href && (
            <Link
              href={href}
              className="inline-flex items-center gap-1 text-sm font-semibold text-accent transition hover:underline"
            >
              {linkLabel}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          )}
        </div>
      )}
      <ul className="rail -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
        {items.map((product) => (
          <li
            key={product.id}
            className="w-[min(60vw,240px)] shrink-0 snap-start sm:w-[240px]"
          >
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
