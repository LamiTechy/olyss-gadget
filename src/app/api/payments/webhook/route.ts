import { NextResponse } from "next/server";
import { markOrderPaid } from "@/lib/orders";
import { verifyPaystackSignature } from "@/lib/paystack";

/**
 * Paystack webhook. The signature is checked against the raw request body
 * (HMAC-SHA512) before anything is trusted. Safe to receive more than once:
 * markOrderPaid is idempotent.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  if (!verifyPaystackSignature(rawBody, signature)) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  let event: {
    event?: string;
    data?: { reference?: string; amount?: number; status?: string };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new NextResponse("Invalid payload", { status: 400 });
  }

  if (event.event === "charge.success" && event.data?.reference) {
    const amount =
      typeof event.data.amount === "number" ? event.data.amount / 100 : null;
    try {
      await markOrderPaid(event.data.reference, amount);
    } catch (error) {
      console.error("[webhook] markOrderPaid failed:", error);
      return new NextResponse("Processing error", { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}
