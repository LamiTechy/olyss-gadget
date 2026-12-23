"use client";

import { naira, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/button";

export function Price({
  price,
  compareAt,
  size = "md",
  className,
  align = "left",
}: {
  price: number;
  compareAt?: number | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  align?: "left" | "center";
}) {
  const onSale = !!compareAt && compareAt > price;
  const sizes = {
    sm: "text-[0.95rem]",
    md: "text-base",
    lg: "text-lg",
    xl: "text-2xl",
  } as const;

  return (
    <div
      className={cn(
        "flex flex-wrap items-baseline gap-x-2 gap-y-0.5",
        align === "center" && "justify-center",
        className
      )}
    >
      <span
        className={cn(
          "tnum font-display font-extrabold tracking-[-0.02em]",
          onSale ? "text-deal-text" : "text-ink",
          sizes[size]
        )}
      >
        {naira(price)}
      </span>
      {onSale && (
        <span className="tnum text-[0.8rem] text-ink-3 line-through decoration-danger/70">
          {naira(compareAt!)}
        </span>
      )}
      {onSale && (
        <Badge tone="deal" className="px-2 py-0.5">
          −{Math.round(((compareAt! - price) / compareAt!) * 100)}%
        </Badge>
      )}
    </div>
  );
}
