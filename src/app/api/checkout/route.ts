import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getSessionUser } from "@/lib/auth-helpers";
import {
  CheckoutError,
  checkoutSchema,
  createOrder,
  updateOrderStatus,
} from "@/lib/orders";
import { initializePaystack, paystackConfigured } from "@/lib/paystack";
import { clientKey, firstIssue, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { requestOrigin } from "@/lib/site";

/**
 * Places an order. Prices, stock and promo discounts are re-checked on the
 * server inside a transaction — the client only sends product ids and qty.
 */
export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "checkout"), 10, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: firstIssue(parsed.error) },
      { status: 400 }
    );
  }

  const user = await getSessionUser();

  let created;
  try {
    created = await createOrder(parsed.data, user?.id ?? null);
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 409 });
    }
    if (error instanceof ZodError) {
      return NextResponse.json(
        { ok: false, error: firstIssue(error) },
        { status: 400 }
      );
    }
    console.error("[checkout] failed:", error);
    return NextResponse.json(
      { ok: false, error: "We could not place your order. Please try again." },
      { status: 500 }
    );
  }

  const order = created.order;
  const origin = requestOrigin(request);

  if (order.paymentMethod === "paystack") {
    if (paystackConfigured) {
      const init = await initializePaystack({
        email: order.email,
        amountNaira: order.total,
        reference: order.paymentRef!,
        callbackUrl: `${origin}/checkout/verify`,
        metadata: {
          orderNumber: order.number,
          orderId: order.id,
          cancel_action: `${origin}/checkout`,
        },
      });
      if (!init) {
        // Release reserved stock so the customer can try again.
        await updateOrderStatus(order.id, "cancelled", "Payment could not start").catch(
          () => null
        );
        return NextResponse.json(
          {
            ok: false,
            error: "Payment could not start. No money left your account — please try again.",
          },
          { status: 502 }
        );
      }
      return NextResponse.json({
        ok: true,
        orderNumber: order.number,
        email: order.email,
        reference: order.paymentRef ?? null,
        redirectUrl: init.authorizationUrl,
        simulated: false,
      });
    }

    // Local / demo mode: Paystack key not configured yet.
    return NextResponse.json({
      ok: true,
      orderNumber: order.number,
      email: order.email,
      reference: order.paymentRef ?? null,
      redirectUrl: `/checkout/verify?reference=${encodeURIComponent(order.paymentRef ?? "")}&simulated=1`,
      simulated: true,
    });
  }

  // Pay on delivery — confirmed immediately.
  return NextResponse.json({
    ok: true,
    orderNumber: order.number,
    email: order.email,
    reference: order.paymentRef ?? null,
    redirectUrl: `/order/${order.number}?email=${encodeURIComponent(order.email)}&placed=1`,
    simulated: false,
  });
}
