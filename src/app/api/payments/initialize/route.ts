import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { lookupOrder } from "@/lib/order-access";
import { generatePaymentRef } from "@/lib/orders";
import { initializePaystack, paystackConfigured } from "@/lib/paystack";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { requestOrigin } from "@/lib/site";

/**
 * Starts (or restarts) a Paystack payment for an existing unpaid order —
 * used by the "Complete payment" button on the order page. Access is checked
 * with the same lookup as the order page itself.
 */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "pay-init"), 15, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  let body: { orderNumber?: string; email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  const orderNumber = (body.orderNumber ?? "").trim();
  const email = (body.email ?? "").trim();
  if (!orderNumber || !email) {
    return NextResponse.json(
      { ok: false, error: "Order number and email are required." },
      { status: 400 }
    );
  }

  const lookup = await lookupOrder(orderNumber, email);
  if (lookup.state === "not_found") {
    return NextResponse.json({ ok: false, error: "Order not found." }, { status: 404 });
  }
  if (lookup.state === "locked") {
    return NextResponse.json({ ok: false, error: "Not authorised for this order." }, { status: 403 });
  }

  const order = lookup.order;
  const orderUrl = `/order/${order.number}?email=${encodeURIComponent(order.email)}&placed=1`;

  if (order.paymentMethod !== "paystack") {
    return NextResponse.json(
      { ok: false, error: "This order is set to pay on delivery." },
      { status: 400 }
    );
  }
  if (order.paymentStatus === "paid") {
    return NextResponse.json({ ok: true, redirectUrl: orderUrl });
  }
  if (order.status === "cancelled" || order.status === "refunded") {
    return NextResponse.json(
      { ok: false, error: "This order can no longer be paid. Contact us on WhatsApp." },
      { status: 409 }
    );
  }

  // Fresh reference each attempt so an abandoned transaction cannot collide
  // with the one we are about to create.
  const reference = generatePaymentRef(order.number);
  const db = await getDb();
  await db
    .update(orders)
    .set({ paymentRef: reference })
    .where(eq(orders.id, order.id));

  const origin = requestOrigin(request);

  if (paystackConfigured) {
    const init = await initializePaystack({
      email: order.email,
      amountNaira: order.total,
      reference,
      callbackUrl: `${origin}/checkout/verify`,
      metadata: {
        orderNumber: order.number,
        orderId: order.id,
        retry: true,
        cancel_action: `${origin}/order/${order.number}?email=${encodeURIComponent(order.email)}`,
      },
    });
    if (!init) {
      return NextResponse.json(
        {
          ok: false,
          error: "Payment could not start. No money left your account — please try again.",
        },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true, redirectUrl: init.authorizationUrl });
  }

  // Demo mode: no Paystack key configured on this store yet.
  return NextResponse.json({
    ok: true,
    redirectUrl: `/checkout/verify?reference=${encodeURIComponent(reference)}&simulated=1`,
  });
}
