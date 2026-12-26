"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/store/cart";

const KEY = "olyss-pending-payment";
const TTL_MS = 30 * 60 * 1000;

/**
 * Settles a pending online payment: when this order is confirmed and it is
 * the one we sent the customer to Paystack for, empty the cart and forget the
 * flag. Until payment succeeds the cart is kept — an abandoned checkout must
 * not wipe what the shopper was buying.
 */
export function CartSettler({
  orderNumber,
  settled,
}: {
  orderNumber: string;
  settled: boolean;
}) {
  useEffect(() => {
    if (!settled) return;
    try {
      const raw = sessionStorage.getItem(KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as { orderNumber?: string; at?: number };
      if (data.orderNumber !== orderNumber) return;
      sessionStorage.removeItem(KEY);
      if (typeof data.at === "number" && Date.now() - data.at > TTL_MS) return;
      useCart.getState().clear();
    } catch {
      sessionStorage.removeItem(KEY);
    }
  }, [orderNumber, settled]);

  return null;
}
