import "server-only";
import { getSessionUser } from "@/lib/auth-helpers";
import {
  getOrderByNumber,
  orderContactMatches,
  type OrderWithItems,
} from "@/lib/orders";

export type OrderLookup =
  | { state: "not_found" }
  | { state: "locked"; number: string }
  | { state: "ok"; order: OrderWithItems; email: string };

/**
 * Order pages are private. Access is granted to the signed-in owner, an admin,
 * or anyone who supplies the email / phone used on the order.
 */
export async function lookupOrder(
  rawNumber: string,
  contact: string
): Promise<OrderLookup> {
  const number = decodeURIComponent(rawNumber).trim();
  const order = await getOrderByNumber(number).catch(() => null);

  if (!order) {
    // Invalid reference format — treat as not found (any other DB errors too).
    return { state: "not_found" };
  }

  const user = await getSessionUser();
  const allowed =
    (user && (user.role === "admin" || order.userId === user.id)) ||
    orderContactMatches(order, contact);

  if (!allowed) return { state: "locked", number: order.number };
  return { state: "ok", order, email: contact.trim() || order.email };
}

export type WarrantyCard = {
  ref: string;
  itemName: string;
  months: number;
  expiresAt: string | null;
};

/** Pair each warrantied order item with its warranty reference. */
export function warrantyCardsFor(order: OrderWithItems): WarrantyCard[] {
  const refs = Array.isArray(order.warrantyRefs)
    ? (order.warrantyRefs as { id?: string; itemName?: string; months?: number; expiresAt?: string }[])
    : [];

  const cards: WarrantyCard[] = [];
  let refIndex = 0;

  for (const item of order.items) {
    if (item.warrantyMonths <= 0) continue;
    for (let n = 0; n < item.qty; n++) {
      const ref = refs[refIndex];
      cards.push({
        ref: ref?.id ?? `WAR-${order.number.replace(/^OL-/, "")}-${refIndex + 1}`,
        itemName: item.name,
        months: ref?.months ?? item.warrantyMonths,
        expiresAt: ref?.expiresAt ?? null,
      });
      refIndex += 1;
    }
  }

  return cards;
}
