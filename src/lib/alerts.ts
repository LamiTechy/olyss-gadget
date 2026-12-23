import "server-only";
import { and, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  priceAlerts,
  products,
  stockAlerts,
} from "@/db/schema";
import { sendPriceAlertEmail } from "@/lib/email";
import { notifyAllSubscribers } from "@/lib/push";
import { naira } from "@/lib/utils";
import { site } from "@/lib/site";

/**
 * Notify "back in stock" subscribers after an admin restocks a product.
 * Returns how many emails were queued.
 */
export async function notifyBackInStock(productId: string): Promise<number> {
  const db = await getDb();
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product || product.stock <= 0 || product.archived) return 0;

  const alerts = await db
    .select()
    .from(stockAlerts)
    .where(
      and(eq(stockAlerts.productId, productId), isNull(stockAlerts.notifiedAt))
    );
  if (alerts.length === 0) return 0;

  const url = `${site.origin}/product/${product.slug}`;
  await Promise.all(
    alerts.map(async (alert) => {
      await sendPriceAlertEmail({
        email: alert.email,
        productName: product.name,
        productUrl: url,
        price: product.price,
        kind: "back_in_stock",
      });
    })
  );

  await db
    .update(stockAlerts)
    .set({ notifiedAt: new Date() })
    .where(
      and(eq(stockAlerts.productId, productId), isNull(stockAlerts.notifiedAt))
    );

  void notifyAllSubscribers({
    title: "Back in stock",
    body: `${product.name} is available again at ${naira(product.price)}.`,
    url: `/product/${product.slug}`,
    tag: `stock-${product.id}`,
  }).catch(() => null);

  return alerts.length;
}

/**
 * Notify price-drop subscribers when an admin lowers a product's price.
 * Subscribers without a target price hear about any drop.
 */
export async function notifyPriceDrop(
  productId: string,
  oldPrice: number,
  newPrice: number
): Promise<number> {
  if (newPrice >= oldPrice) return 0;

  const db = await getDb();
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product || product.archived) return 0;

  const candidates = await db
    .select()
    .from(priceAlerts)
    .where(
      and(
        eq(priceAlerts.productId, productId),
        eq(priceAlerts.kind, "price_drop"),
        isNull(priceAlerts.notifiedAt),
        or(
          isNull(priceAlerts.targetPrice),
          lte(priceAlerts.targetPrice, newPrice)
        )
      )
    )
    .limit(200);

  if (candidates.length === 0) return 0;

  const url = `${site.origin}/product/${product.slug}`;
  await Promise.all(
    candidates.map((alert) =>
      sendPriceAlertEmail({
        email: alert.email,
        productName: product.name,
        productUrl: url,
        price: newPrice,
        kind: "price_drop",
      })
    )
  );

  await db
    .update(priceAlerts)
    .set({ notifiedAt: new Date() })
    .where(
      inArray(
        priceAlerts.id,
        candidates.map((c) => c.id)
      )
    );

  void notifyAllSubscribers({
    title: "Price drop",
    body: `${product.name} just dropped to ${naira(newPrice)}.`,
    url: `/product/${product.slug}`,
    tag: `price-${product.id}`,
  }).catch(() => null);

  return candidates.length;
}

/** Used by admin touch-ups: recompute total stock from variants. */
export async function syncProductStockFromVariants(productId: string) {
  const db = await getDb();
  await db
    .update(products)
    .set({
      stock: sql`coalesce((select sum(${sql.raw("stock")}) from product_variants where product_id = ${productId} and archived = false), 0)`,
    })
    .where(eq(products.id, productId));
}
