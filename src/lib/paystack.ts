import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const SECRET = process.env.PAYSTACK_SECRET_KEY ?? "";

export const paystackConfigured = SECRET.length > 0;

export type PaystackInitInput = {
  email: string;
  amountNaira: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
};

export type PaystackInitResult = {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
};

/** Create a Paystack transaction. Returns null when Paystack is not configured. */
export async function initializePaystack(
  input: PaystackInitInput
): Promise<PaystackInitResult | null> {
  if (!paystackConfigured) return null;

  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SECRET}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      amount: Math.round(input.amountNaira * 100), // kobo
      reference: input.reference,
      callback_url: input.callbackUrl,
      currency: "NGN",
      channels: ["card", "bank", "ussd", "bank_transfer"],
      metadata: input.metadata ?? {},
    }),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    data?: { authorization_url?: string; access_code?: string; reference?: string };
  } | null;

  if (!res.ok || !data?.status || !data.data?.authorization_url) {
    console.error("[paystack] initialize failed:", data?.message ?? res.status);
    return null;
  }

  return {
    authorizationUrl: data.data.authorization_url,
    accessCode: data.data.access_code ?? "",
    reference: data.data.reference ?? input.reference,
  };
}

export type PaystackVerifyResult = {
  status: "success" | "failed" | "pending" | "unavailable";
  amountNaira: number | null;
  reference: string;
  channel?: string | null;
};

/** Verify a transaction reference directly with Paystack. */
export async function verifyPaystack(
  reference: string
): Promise<PaystackVerifyResult> {
  if (!paystackConfigured) {
    return { status: "unavailable", amountNaira: null, reference };
  }

  const res = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${SECRET}` },
      cache: "no-store",
    }
  );

  const data = (await res.json().catch(() => null)) as {
    status?: boolean;
    data?: {
      status?: string;
      amount?: number;
      reference?: string;
      channel?: string;
    };
  } | null;

  if (!res.ok || !data?.status || !data.data) {
    return { status: "failed", amountNaira: null, reference };
  }

  const txStatus = data.data.status;
  const status: PaystackVerifyResult["status"] =
    txStatus === "success" ? "success" : txStatus === "failed" ? "failed" : "pending";

  return {
    status,
    amountNaira: typeof data.data.amount === "number" ? data.data.amount / 100 : null,
    reference: data.data.reference ?? reference,
    channel: data.data.channel ?? null,
  };
}

/** Validate the `x-paystack-signature` HMAC-SHA512 header against the raw body. */
export function verifyPaystackSignature(
  rawBody: string,
  signature: string | null
): boolean {
  if (!SECRET || !signature) return false;
  const expected = createHmac("sha512", SECRET).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
