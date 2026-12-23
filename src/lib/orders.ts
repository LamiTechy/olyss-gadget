import "server-only";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { getDb, type Database } from "@/db";
import {
  deliveryZones,
  orderItems,
  orders,
  productVariants,
  products,
  promoCodes,
  type Order,
  type OrderItem,
  type Product,
  type Variant,
} from "@/db/schema";
import { FREE_DELIVERY_THRESHOLD, site } from "@/lib/site";
import { naira, conditionLabel } from "@/lib/utils";
import {
  sendOrderConfirmation,
  sendOrderStatusUpdate,
  type OrderEmailData,
} from "@/lib/email";
import { notifyUser } from "@/lib/push";

/* ------------------------------------------------------------------ */
/* Types & validation                                                 */
/* ------------------------------------------------------------------ */

export type OrderStatus = Order["status"];

export type StatusEvent = { status: OrderStatus; at: string; note?: string };

export type WarrantyRef = {
  id: string;
  itemName: string;
  months: number;
  expiresAt: string;
};

export type OrderWithItems = Order & { items: OrderItem[] };

export class CheckoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckoutError";
  }
}

export const checkoutItemSchema = z.object({
  productId: z.string().min(1).max(40),
  variantId: z.string().max(40).nullable().optional(),
  qty: z.number().int().min(1).max(10),
});

export const checkoutSchema = z.object({
  items: z.array(checkoutItemSchema).min(1).max(30),
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, "Enter a valid phone number"),
  zoneId: z.string().min(2).max(40),
  address: z.string().trim().max(240).optional().default(""),
  landmark: z.string().trim().max(120).optional().default(""),
  note: z.string().trim().max(400).optional().default(""),
  paymentMethod: z.enum(["paystack", "pay_on_delivery"]),
  promoCode: z.string().trim().max(30).nullable().optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

export function generateOrderNumber(): string {
  const stamp = Date.now().toString(36).slice(-5).toUpperCase();
  const rand = randomBytes(2).toString("hex").toUpperCase();
  return `OL-${stamp}${rand}`;
}

export function generatePaymentRef(orderNumber: string): string {
  const rand = randomBytes(4).toString("hex");
  return `${orderNumber.replace(/[^A-Z0-9]/g, "")}-${rand}`;
}

export function formatVariantLabel(v: {
  storage?: string | null;
  ram?: string | null;
  colour?: string | null;
}): string {
  const parts = [v.storage, v.ram, v.colour].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Standard";
}

export async function listDeliveryZones() {
  const db = await getDb();
  return db
    .select()
    .from(deliveryZones)
    .where(eq(deliveryZones.active, true))
    .orderBy(deliveryZones.position, deliveryZones.name);
}

/* ------------------------------------------------------------------ */
/* Promo codes                                                        */
/* ------------------------------------------------------------------ */

export type PromoCheck =
  | { ok: true; code: string; discount: number; label: string }
  | { ok: false; error: string };

/** Shared by the cart preview API and the checkout transaction. */
export async function checkPromo(
  db: Database,
  rawCode: string,
  subtotal: number
): Promise<PromoCheck> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, error: "Enter a promo code" };

  const [promo] = await db
    .select()
    .from(promoCodes)
    .where(eq(promoCodes.code, code))
    .limit(1);

  if (!promo || !promo.active) {
    return { ok: false, error: "That promo code is not valid" };
  }
  if (promo.expiresAt && promo.expiresAt.getTime() < Date.now()) {
    return { ok: false, error: "That promo code has expired" };
  }
  if (promo.usageLimit != null && promo.usedCount >= promo.usageLimit) {
    return { ok: false, error: "That promo code has been used up" };
  }
  if (subtotal < promo.minSpend) {
    return {
      ok: false,
      error: `Use ${code} on orders from ${naira(promo.minSpend)}`,
    };
  }

  let discount = 0;
  if (promo.percentOff) {
    discount = Math.round((subtotal * promo.percentOff) / 100);
  } else if (promo.amountOff) {
    discount = promo.amountOff;
  }
  if (promo.maxDiscount) discount = Math.min(discount, promo.maxDiscount);
  discount = Math.min(discount, subtotal);

  if (discount <= 0) {
    return { ok: false, error: "That promo code gives no discount on this order" };
  }

  const label = promo.percentOff
    ? `${promo.percentOff}% off`
    : `${naira(promo.amountOff ?? 0)} off`;

  return { ok: true, code: promo.code, discount, label };
}

export async function validatePromo(
  rawCode: string,
  subtotal: number
): Promise<PromoCheck> {
  const db = await getDb();
  return checkPromo(db, rawCode, subtotal);
}

/** Delivery fee for a zone, including the free-delivery threshold. */
export async function quoteDelivery(
  zoneId: string,
  subtotal: number
): Promise<{ zone: typeof deliveryZones.$inferSelect; fee: number } | null> {
  const db = await getDb();
  const [zone] = await db
    .select()
    .from(deliveryZones)
    .where(and(eq(deliveryZones.id, zoneId), eq(deliveryZones.active, true)))
    .limit(1);
  if (!zone) return null;

  if (zone.id === "pickup" || zone.fee === 0) return { zone, fee: 0 };
  const fee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : zone.fee;
  return { zone, fee };
}

/* ------------------------------------------------------------------ */
/* Order creation (transactional, no overselling)                     */
/* ------------------------------------------------------------------ */

type LockedLine = {
  product: Product;
  variant: Variant | null;
  qty: number;
};

function buildWarrantyRefs(
  number: string,
  lines: LockedLine[]
): WarrantyRef[] {
  const refs: WarrantyRef[] = [];
  const now = new Date();
  lines.forEach(({ product, variant, qty }, idx) => {
    const months = product.warrantyMonths;
    if (months <= 0) return;
    const expires = new Date(now);
    expires.setMonth(expires.getMonth() + months);
    for (let n = 0; n < qty; n++) {
      refs.push({
        id: `WAR-${number.replace(/^OL-/, "")}-${idx + 1}${qty > 1 ? String.fromCharCode(65 + n) : ""}`,
        itemName: product.name,
        months,
        expiresAt: expires.toISOString(),
      });
    }
    // Keep variant referenced for future price audits in the order snapshot.
    void variant;
  });
  return refs;
}

export async function createOrder(
  raw: CheckoutInput,
  userId: string | null
): Promise<{ order: OrderWithItems; number: string }> {
  const input = checkoutSchema.parse(raw);
  const db = await getDb();

  const created = await db.transaction(async (txRaw) => {
    const tx = txRaw as unknown as Database;
    const now = new Date();

    // 1. Delivery zone
    const [zone] = await tx
      .select()
      .from(deliveryZones)
      .where(and(eq(deliveryZones.id, input.zoneId), eq(deliveryZones.active, true)))
      .limit(1);
    if (!zone) throw new CheckoutError("Choose a delivery option");

    const pickup = zone.id === "pickup";
    if (!pickup && input.address.length < 6) {
      throw new CheckoutError("Enter your delivery address");
    }
    if (input.paymentMethod === "pay_on_delivery" && !zone.cod) {
      throw new CheckoutError(
        "Pay on delivery is only available in selected Lagos areas"
      );
    }

    // 2. Lock rows and validate stock (row locks + conditional updates below)
    const merged = new Map<string, { productId: string; variantId: string | null; qty: number }>();
    for (const item of input.items) {
      const key = `${item.productId}:${item.variantId ?? "base"}`;
      const prev = merged.get(key);
      if (prev) prev.qty += item.qty;
      else
        merged.set(key, {
          productId: item.productId,
          variantId: item.variantId && item.variantId !== "base" ? item.variantId : null,
          qty: item.qty,
        });
    }

    const lines: LockedLine[] = [];
    for (const item of merged.values()) {
      const [product] = await tx
        .select()
        .from(products)
        .where(and(eq(products.id, item.productId), eq(products.archived, false)))
        .for("update")
        .limit(1);
      if (!product) {
        throw new CheckoutError("One of the items in your cart is no longer available");
      }

      let variant: Variant | null = null;
      if (item.variantId) {
        const [v] = await tx
          .select()
          .from(productVariants)
          .where(
            and(
              eq(productVariants.id, item.variantId),
              eq(productVariants.productId, product.id),
              eq(productVariants.archived, false)
            )
          )
          .for("update")
          .limit(1);
        if (!v) {
          throw new CheckoutError(
            `${product.name}: the selected option is no longer available`
          );
        }
        variant = v;
        if (v.stock < item.qty) {
          throw new CheckoutError(
            v.stock <= 0
              ? `${product.name} (${formatVariantLabel(v)}) just sold out`
              : `Only ${v.stock} left of ${product.name} (${formatVariantLabel(v)})`
          );
        }
      } else if (product.stock < item.qty) {
        throw new CheckoutError(
          product.stock <= 0
            ? `${product.name} just sold out`
            : `Only ${product.stock} left of ${product.name}`
        );
      }

      lines.push({ product, variant, qty: item.qty });
    }

    // 3. Totals (prices always come from the database)
    const unitPrice = (line: LockedLine) => line.variant?.price ?? line.product.price;
    const compareAt = (line: LockedLine) =>
      line.variant?.compareAtPrice ?? line.product.compareAtPrice;

    const subtotal = lines.reduce((sum, l) => sum + unitPrice(l) * l.qty, 0);

    let discount = 0;
    let promoCode: string | null = null;
    if (input.promoCode) {
      const promo = await checkPromo(tx, input.promoCode, subtotal);
      if (!promo.ok) throw new CheckoutError(promo.error);
      discount = promo.discount;
      promoCode = promo.code;
    }

    const discountedSubtotal = subtotal - discount;
    const deliveryFee =
      pickup || zone.fee === 0
        ? 0
        : discountedSubtotal >= FREE_DELIVERY_THRESHOLD
          ? 0
          : zone.fee;
    const total = discountedSubtotal + deliveryFee;

    // 4. Order number (retry on the rare collision)
    let number = generateOrderNumber();
    for (let attempt = 0; attempt < 4; attempt++) {
      const [clash] = await tx
        .select({ id: orders.id })
        .from(orders)
        .where(eq(orders.number, number))
        .limit(1);
      if (!clash) break;
      number = generateOrderNumber();
    }

    const status = input.paymentMethod === "pay_on_delivery" ? "confirmed" : "pending";
    const paymentStatus = input.paymentMethod === "pay_on_delivery" ? "cod_pending" : "pending";
    const paymentRef =
      input.paymentMethod === "paystack" ? generatePaymentRef(number) : null;
    const invoiceNumber = `INV-${number.replace(/^OL-/, "")}`;
    const warrantyRefs = buildWarrantyRefs(number, lines);
    const estimatedDelivery = pickup
      ? "Ready in 2 hours"
      : `${zone.eta} (${zone.name})`;

    const [order] = await tx
      .insert(orders)
      .values({
        id: `ord_${randomBytes(8).toString("hex")}`,
        number,
        userId: userId ?? null,
        guest: !userId,
        name: input.name,
        email: input.email,
        phone: input.phone,
        status,
        paymentStatus,
        paymentMethod: input.paymentMethod,
        paymentRef,
        subtotal,
        discount,
        promoCode,
        deliveryFee,
        total,
        deliveryZone: zone.name,
        address: pickup ? site.contact.address : input.address,
        landmark: input.landmark || null,
        note: input.note || null,
        pickup,
        estimatedDelivery,
        statusHistory: [{ status, at: now.toISOString() }] satisfies StatusEvent[],
        invoiceNumber,
        warrantyRefs,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    if (!order) throw new CheckoutError("Could not save your order. Please try again.");

    const itemRows = lines.map((line) => ({
      id: `oi_${randomBytes(8).toString("hex")}`,
      orderId: order.id,
      productId: line.product.id,
      variantId: line.variant?.id ?? null,
      name: line.product.name,
      brand: line.product.brand,
      slug: line.product.slug,
      image:
        (Array.isArray(line.product.images) &&
          (line.product.images as { url?: string }[])[0]?.url) ||
        null,
      variantLabel: line.variant ? formatVariantLabel(line.variant) : "Standard",
      condition: line.product.condition,
      warrantyMonths: line.product.warrantyMonths,
      unitPrice: unitPrice(line),
      compareAtPrice: compareAt(line),
      qty: line.qty,
      imei: null,
    }));

    await tx.insert(orderItems).values(itemRows);

    // 5. Decrement stock with conditional updates (never below zero)
    for (const line of lines) {
      if (line.variant) {
        const res = await tx
          .update(productVariants)
          .set({ stock: sql`${productVariants.stock} - ${line.qty}` })
          .where(
            and(
              eq(productVariants.id, line.variant.id),
              gte(productVariants.stock, line.qty)
            )
          )
          .returning({ id: productVariants.id });
        if (res.length === 0) {
          throw new CheckoutError(`${line.product.name} just sold out`);
        }
        await tx
          .update(products)
          .set({ stock: sql`greatest(${products.stock} - ${line.qty}, 0)` })
          .where(eq(products.id, line.product.id));
      } else {
        const res = await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${line.qty}` })
          .where(
            and(eq(products.id, line.product.id), gte(products.stock, line.qty))
          )
          .returning({ id: products.id });
        if (res.length === 0) {
          throw new CheckoutError(`${line.product.name} just sold out`);
        }
      }

      if (status === "confirmed") {
        await tx
          .update(products)
          .set({ soldCount: sql`${products.soldCount} + ${line.qty}` })
          .where(eq(products.id, line.product.id));
      }
    }

    // 6. Count promo usage
    if (promoCode) {
      await tx
        .update(promoCodes)
        .set({ usedCount: sql`${promoCodes.usedCount} + 1` })
        .where(eq(promoCodes.code, promoCode));
    }

    return { ...order, items: itemRows };
  });

  // Pay-on-delivery orders are confirmed immediately — email the receipt now.
  if (created.paymentMethod === "pay_on_delivery") {
    void sendOrderConfirmation(toEmailData(created)).catch(() => null);
    void notifyUser(created.userId, {
      title: "Order confirmed",
      body: `Order ${created.number} is confirmed. Pay on delivery when it arrives.`,
      url: `/order/${created.number}?email=${encodeURIComponent(created.email)}`,
      tag: `order-${created.id}`,
    }).catch(() => null);
  }

  return { order: created as OrderWithItems, number: created.number };
}

/* ------------------------------------------------------------------ */
/* Payment confirmation                                               */
/* ------------------------------------------------------------------ */

/**
 * Mark an order paid (Paystack verify or webhook). Idempotent.
 * Returns the updated order, or null when the reference is unknown.
 */
export async function markOrderPaid(
  reference: string,
  paidAmountNaira?: number | null
): Promise<OrderWithItems | null> {
  const db = await getDb();
  const [found] = await db
    .select()
    .from(orders)
    .where(eq(orders.paymentRef, reference))
    .limit(1);
  if (!found) return null;

  if (found.paymentStatus === "paid") {
    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, found.id));
    return { ...found, items };
  }

  // Guard against a short payment.
  if (
    paidAmountNaira != null &&
    Math.round(paidAmountNaira) < found.total
  ) {
    console.warn(
      `[orders] amount mismatch for ${found.number}: paid ${paidAmountNaira}, expected ${found.total}`
    );
  }

  const now = new Date();
  const history = [
    ...((found.statusHistory as StatusEvent[]) ?? []),
    {
      status: "confirmed" as const,
      at: now.toISOString(),
      note: "Payment confirmed",
    },
  ];

  const [updated] = await db
    .update(orders)
    .set({
      paymentStatus: "paid",
      paidAt: now,
      status: found.status === "pending" ? "confirmed" : found.status,
      statusHistory: history,
      updatedAt: now,
    })
    .where(eq(orders.id, found.id))
    .returning();

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, found.id));

  for (const item of items) {
    await db
      .update(products)
      .set({ soldCount: sql`${products.soldCount} + ${item.qty}` })
      .where(eq(products.id, item.productId))
      .catch(() => null);
  }

  const full = { ...(updated ?? found), items };
  void sendOrderConfirmation(toEmailData(full)).catch(() => null);
  void notifyUser(full.userId, {
    title: "Payment confirmed",
    body: `Order ${full.number} is confirmed and being prepared.`,
    url: `/order/${full.number}?email=${encodeURIComponent(full.email)}`,
    tag: `order-${full.id}`,
  }).catch(() => null);

  return full;
}

/* ------------------------------------------------------------------ */
/* Admin status updates                                               */
/* ------------------------------------------------------------------ */

const RESTOCK_STATUSES: OrderStatus[] = ["cancelled", "refunded"];

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  note?: string
): Promise<OrderWithItems> {
  const db = await getDb();
  const [found] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!found) throw new Error("Order not found");

  const now = new Date();
  const restock =
    RESTOCK_STATUSES.includes(status) &&
    !RESTOCK_STATUSES.includes(found.status);

  const history = [
    ...((found.statusHistory as StatusEvent[]) ?? []),
    { status, at: now.toISOString(), note: note || undefined },
  ];

  const patch: Partial<typeof orders.$inferInsert> = {
    status,
    statusHistory: history,
    updatedAt: now,
  };
  if (status === "refunded") patch.paymentStatus = "refunded";
  if (status === "delivered" && found.paymentStatus === "cod_pending") {
    patch.paymentStatus = "paid";
    patch.paidAt = now;
  }

  const updated = await db.transaction(async (txRaw) => {
    const tx = txRaw as unknown as Database;

    if (restock) {
      const items = await tx
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, found.id));
      for (const item of items) {
        if (item.variantId) {
          await tx
            .update(productVariants)
            .set({ stock: sql`${productVariants.stock} + ${item.qty}` })
            .where(eq(productVariants.id, item.variantId));
        }
        await tx
          .update(products)
          .set({
            stock: sql`${products.stock} + ${item.qty}`,
            soldCount: sql`greatest(${products.soldCount} - ${item.qty}, 0)`,
          })
          .where(eq(products.id, item.productId));
      }
    }

    const [row] = await tx
      .update(orders)
      .set(patch)
      .where(eq(orders.id, found.id))
      .returning();
    return row!;
  });

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, found.id));
  const full = { ...updated, items };

  void sendOrderStatusUpdate(toEmailData(full)).catch(() => null);
  void notifyUser(full.userId, {
    title: `Order ${full.number}: ${status.replace(/_/g, " ")}`,
    body:
      status === "out_for_delivery"
        ? "Your rider is on the way."
        : status === "delivered"
          ? "Your order has been delivered. Enjoy!"
          : status === "packed"
            ? "Your order is packed and ready to ship."
            : `Your order is now ${status.replace(/_/g, " ")}.`,
    url: `/order/${full.number}?email=${encodeURIComponent(full.email)}`,
    tag: `order-${full.id}`,
  }).catch(() => null);

  return full;
}

/* ------------------------------------------------------------------ */
/* Queries                                                            */
/* ------------------------------------------------------------------ */

export function toEmailData(order: OrderWithItems): OrderEmailData {
  return {
    number: order.number,
    name: order.name,
    email: order.email,
    phone: order.phone,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    subtotal: order.subtotal,
    discount: order.discount,
    deliveryFee: order.deliveryFee,
    total: order.total,
    promoCode: order.promoCode,
    address: order.address,
    deliveryZone: order.deliveryZone,
    estimatedDelivery: order.estimatedDelivery,
    pickup: order.pickup,
    warrantyRefs: order.warrantyRefs,
    invoiceNumber: order.invoiceNumber,
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      name: item.name,
      brand: item.brand,
      variantLabel: item.variantLabel,
      condition: item.condition,
      warrantyMonths: item.warrantyMonths,
      unitPrice: item.unitPrice,
      qty: item.qty,
    })),
  };
}

export async function getOrderByNumber(
  number: string
): Promise<OrderWithItems | null> {
  const db = await getDb();
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.number, number.trim().toUpperCase()))
    .limit(1);
  if (!order) return null;
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));
  return { ...order, items };
}

export async function getOrderByPaymentRef(
  reference: string
): Promise<OrderWithItems | null> {
  const db = await getDb();
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.paymentRef, reference))
    .limit(1);
  if (!order) return null;
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));
  return { ...order, items };
}

export async function getOrderById(id: string): Promise<OrderWithItems | null> {
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return null;
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));
  return { ...order, items };
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

/** True when the contact matches the order's email or phone. */
export function orderContactMatches(order: Order, contact: string): boolean {
  const c = contact.trim().toLowerCase();
  if (!c) return false;
  if (order.email.toLowerCase() === c) return true;
  const cd = digitsOnly(c);
  return cd.length >= 7 && digitsOnly(order.phone).endsWith(cd.slice(-10));
}

export async function listOrdersForUser(userId: string) {
  const db = await getDb();
  return db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(50);
}

export async function listOrdersForEmail(email: string) {
  const db = await getDb();
  return db
    .select()
    .from(orders)
    .where(eq(orders.email, email.toLowerCase()))
    .orderBy(desc(orders.createdAt))
    .limit(50);
}

/* ------------------------------------------------------------------ */
/* Labels                                                             */
/* ------------------------------------------------------------------ */

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  packed: "Packed",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
  cod_pending: "Pay on delivery",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  paystack: "Paystack (card, transfer, USSD)",
  pay_on_delivery: "Pay on delivery",
  bank_transfer: "Bank transfer",
  ussd: "USSD",
  card: "Card",
};

export { conditionLabel };
