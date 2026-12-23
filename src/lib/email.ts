import "server-only";
import { site, naming } from "@/lib/site";
import { conditionLabel, naira, whatsappLink } from "@/lib/utils";

const BREVO_API_KEY = process.env.BREVO_API_KEY ?? "";
const FROM_EMAIL = process.env.BREVO_FROM_EMAIL ?? "hello@olyssgadget.com";
const FROM_NAME = process.env.BREVO_FROM_NAME ?? site.name;
const LIST_ID = process.env.BREVO_LIST_ID
  ? Number(process.env.BREVO_LIST_ID)
  : null;

export const emailConfigured = Boolean(BREVO_API_KEY);

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Send one transactional email through the Brevo API. Never throws. */
export async function sendEmail(input: {
  to: string;
  toName?: string;
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<boolean> {
  if (!emailConfigured) {
    console.log(`[email:dev] to=${input.to} subject=${input.subject}`);
    return false;
  }

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": BREVO_API_KEY,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: FROM_NAME, email: FROM_EMAIL },
        to: [{ email: input.to, name: input.toName ?? input.to }],
        subject: input.subject,
        htmlContent: input.html,
        replyTo: { email: input.replyTo ?? FROM_EMAIL, name: FROM_NAME },
      }),
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("[email] Brevo send failed:", res.status, text.slice(0, 200));
      return false;
    }
    return true;
  } catch (error) {
    console.error("[email] send failed:", (error as Error).message);
    return false;
  }
}

/** Add a newsletter subscriber to the Brevo list. Never throws. */
export async function addBrevoContact(
  email: string,
  name?: string
): Promise<boolean> {
  if (!emailConfigured) {
    console.log(`[email:dev] newsletter signup: ${email}`);
    return false;
  }
  try {
    const res = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: {
        "api-key": BREVO_API_KEY,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email,
        attributes: name ? { FIRSTNAME: name } : undefined,
        listIds: LIST_ID ? [LIST_ID] : undefined,
        updateEnabled: true,
      }),
      cache: "no-store",
    });
    // Brevo returns 201 for created, 204 for updated, 400 if already on list.
    return res.ok || res.status === 204;
  } catch (error) {
    console.error("[email] contact sync failed:", (error as Error).message);
    return false;
  }
}

/** Branded email shell — light, crisp and readable in every client. */
export function emailLayout(opts: {
  preheader?: string;
  heading: string;
  intro?: string;
  body: string;
  cta?: { label: string; url: string };
  footnote?: string;
}): string {
  const cta = opts.cta
    ? `<p style="margin:24px 0 8px"><a href="${opts.cta.url}" style="display:inline-block;background:#2b59ff;color:#ffffff;font-weight:700;font-size:15px;text-decoration:none;padding:13px 22px;border-radius:12px">${escapeHtml(opts.cta.label)}</a></p>`
    : "";
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(opts.heading)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f7f9;font-family:Inter,Arial,Helvetica,sans-serif;color:#0b1220">
    <span style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(opts.preheader ?? opts.heading)}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7f9;padding:24px 12px">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e3e6ec;border-radius:18px;overflow:hidden">
            <tr>
              <td style="background:#0b1220;padding:22px 28px">
                <span style="font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:800;letter-spacing:-0.02em;color:#ffffff">OLYSS</span>
                <span style="font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:500;letter-spacing:0.3em;color:#9aa6bd;margin-left:8px">GADGET</span>
              </td>
            </tr>
            <tr>
              <td style="padding:28px">
                <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#0b1220">${escapeHtml(opts.heading)}</h1>
                ${opts.intro ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#465063">${opts.intro}</p>` : ""}
                ${opts.body}
                ${cta}
                ${opts.footnote ? `<p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:#6b7488">${opts.footnote}</p>` : ""}
              </td>
            </tr>
            <tr>
              <td style="border-top:1px solid #e3e6ec;padding:18px 28px;font-size:12px;line-height:1.6;color:#6b7488">
                ${escapeHtml(site.name)} · ${escapeHtml(site.contact.address)}<br />
                Questions? Reply to this email or WhatsApp us on ${escapeHtml(site.contact.phone)}.<br />
                ${escapeHtml(site.tagline)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/* ------------------------------------------------------------------ */
/* Order email data                                                   */
/* ------------------------------------------------------------------ */

export type OrderEmailItem = {
  name: string;
  brand: string;
  variantLabel: string | null;
  condition: string;
  warrantyMonths: number;
  unitPrice: number;
  qty: number;
};

export type OrderEmailData = {
  number: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  promoCode: string | null;
  address: string | null;
  deliveryZone: string | null;
  estimatedDelivery: string | null;
  pickup: boolean;
  warrantyRefs: unknown;
  invoiceNumber: string | null;
  items: OrderEmailItem[];
  createdAt: Date | string;
};

const paymentLabels: Record<string, string> = {
  paystack: "Paid online (Paystack)",
  bank_transfer: "Bank transfer",
  ussd: "USSD",
  card: "Card",
  pay_on_delivery: "Pay on delivery",
};

function statusLabel(status: string) {
  return status
    .split("_")
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(" ");
}

export function orderAccessUrl(order: { number: string; email: string }) {
  return `${site.origin}/order/${order.number}?email=${encodeURIComponent(order.email)}`;
}

function orderItemsTable(order: OrderEmailData): string {
  const rows = order.items
    .map(
      (item) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #eceef2;font-size:14px;color:#0b1220">
          <strong>${escapeHtml(item.name)}</strong><br />
          <span style="font-size:12px;color:#6b7488">${escapeHtml(item.brand)} · ${escapeHtml(item.variantLabel ?? "Standard")} · ${escapeHtml(conditionLabel(item.condition))}${item.warrantyMonths > 0 ? ` · ${item.warrantyMonths}-month warranty` : ""}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #eceef2;font-size:14px;text-align:center;color:#465063;white-space:nowrap">×${item.qty}</td>
        <td style="padding:10px 0;border-bottom:1px solid #eceef2;font-size:14px;text-align:right;font-weight:700;white-space:nowrap">${naira(item.unitPrice * item.qty)}</td>
      </tr>`
    )
    .join("");

  const row = (label: string, value: string, bold = false) =>
    `<tr><td style="padding:4px 0;font-size:${bold ? "15px" : "14px"};color:${bold ? "#0b1220" : "#465063"};font-weight:${bold ? "700" : "400"}">${label}</td><td style="padding:4px 0;font-size:${bold ? "15px" : "14px"};text-align:right;font-weight:${bold ? "800" : "600"};color:#0b1220">${value}</td></tr>`;

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 4px">${rows}</table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">
    ${row("Subtotal", naira(order.subtotal))}
    ${order.discount > 0 ? row(`Promo discount${order.promoCode ? ` (${escapeHtml(order.promoCode)})` : ""}`, `− ${naira(order.discount)}`) : ""}
    ${row("Delivery", order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee))}
    ${row("Total", naira(order.total), true)}
  </table>`;
}

function warrantyRefsHtml(order: OrderEmailData): string {
  const refs = Array.isArray(order.warrantyRefs)
    ? (order.warrantyRefs as { id?: string; itemName?: string; months?: number; expiresAt?: string }[])
    : [];
  const lines = order.items
    .filter((item) => item.warrantyMonths > 0)
    .map((item, idx) => {
      const ref = refs.find((r) => r.itemName === item.name && r.months === item.warrantyMonths) ?? refs[idx];
      const expires = ref?.expiresAt
        ? new Date(ref.expiresAt).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })
        : null;
      return `<li style="margin:0 0 6px;font-size:13px;line-height:1.5;color:#465063"><strong style="color:#0b1220">${escapeHtml(item.name)}</strong> — ${item.warrantyMonths} months${ref?.id ? ` · ref ${escapeHtml(ref.id)}` : ""}${expires ? ` · valid until ${expires}` : ""}</li>`;
    })
    .join("");
  if (!lines) return "";
  return `<div style="margin-top:18px;padding:14px 16px;border-radius:12px;background:#e6f6ee">
    <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#0f8a4f;text-transform:uppercase;letter-spacing:0.04em">Warranty details</p>
    <ul style="margin:0;padding:0 0 0 18px">${lines}</ul>
  </div>`;
}

function orderFooterHtml(order: OrderEmailData): string {
  const wa = whatsappLink(
    site.contact.whatsapp,
    `Hi ${site.shortName}, I have a question about order ${order.number}.`
  );
  const delivery = order.pickup
    ? `<strong>Store pickup</strong> — ${escapeHtml(site.contact.address)}`
    : `<strong>${escapeHtml(order.deliveryZone ?? "Delivery")}</strong> — ${escapeHtml(order.address ?? "")}${order.estimatedDelivery ? ` (${escapeHtml(order.estimatedDelivery)})` : ""}`;
  return `<div style="margin-top:18px;padding:14px 16px;border-radius:12px;background:#f6f7f9;font-size:13px;line-height:1.6;color:#465063">
      <p style="margin:0 0 4px"><strong style="color:#0b1220">Delivery</strong><br />${delivery}</p>
      <p style="margin:0 0 4px"><strong style="color:#0b1220">Payment</strong><br />${escapeHtml(paymentLabels[order.paymentMethod] ?? order.paymentMethod)} · ${escapeHtml(statusLabel(order.paymentStatus))}</p>
      <p style="margin:0"><strong style="color:#0b1220">Need help?</strong><br /><a href="${wa}" style="color:#2b59ff">WhatsApp us</a> — quote order ${escapeHtml(order.number)}.</p>
    </div>`;
}

/** Order confirmation + receipt with warranty details. */
export async function sendOrderConfirmation(order: OrderEmailData) {
  const url = orderAccessUrl(order);
  const paid = order.paymentStatus === "paid";
  const html = emailLayout({
    preheader: `Order ${order.number} confirmed — thank you, ${order.name.split(" ")[0]}!`,
    heading: `Thanks for your order, ${order.name.split(" ")[0]}!`,
    intro: `We received order <strong>${escapeHtml(order.number)}</strong>. ${
      paid
        ? "Your payment is confirmed and we're preparing your gadget."
        : order.paymentMethod === "pay_on_delivery"
          ? "You chose pay on delivery. Please have the exact amount ready when your rider arrives."
          : "Your order is confirmed. We'll start packing as soon as payment is verified."
    }`,
    body: `${orderItemsTable(order)}
      ${warrantyRefsHtml(order)}
      ${orderFooterHtml(order)}
      <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#465063">Your IMEI and warranty card are issued with your receipt when your order is delivered. Keep this email for your records.</p>`,
    cta: { label: "Track your order", url },
    footnote: `Order ${escapeHtml(order.number)} · Invoice ${escapeHtml(order.invoiceNumber ?? order.number)} · ${new Date(order.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}`,
  });

  return sendEmail({
    to: order.email,
    toName: order.name,
    subject: `Order ${order.number} confirmed — ${site.name}`,
    html,
  });
}

/** Status update email (packed, out for delivery, delivered, cancelled…). */
export async function sendOrderStatusUpdate(order: OrderEmailData) {
  const url = orderAccessUrl(order);
  const messages: Record<string, { subject: string; line: string }> = {
    confirmed: {
      subject: `Order ${order.number} confirmed`,
      line: "Your order is confirmed. We're getting your gadget ready.",
    },
    packed: {
      subject: `Order ${order.number} is packed and ready`,
      line: "Your order is packed. It will leave our Victoria Island store shortly.",
    },
    out_for_delivery: {
      subject: `Order ${order.number} is on the way`,
      line: "Your rider is on the way. Please keep your phone close so we can reach you.",
    },
    delivered: {
      subject: `Order ${order.number} delivered — enjoy!`,
      line: "Your order has been delivered. Check the device and keep your warranty card safe.",
    },
    cancelled: {
      subject: `Order ${order.number} cancelled`,
      line: "Your order has been cancelled. If you paid online, your refund is on its way (3–7 working days).",
    },
    refunded: {
      subject: `Order ${order.number} refunded`,
      line: "Your refund has been processed. It can take 3–7 working days to reach you.",
    },
    pending: {
      subject: `Order ${order.number} received`,
      line: "We received your order and will confirm it shortly.",
    },
  };
  const msg = messages[order.status] ?? {
    subject: `Order ${order.number} update`,
    line: `Your order status is now: ${statusLabel(order.status)}.`,
  };

  const html = emailLayout({
    preheader: msg.line,
    heading: msg.subject,
    intro: `Hi ${escapeHtml(order.name.split(" ")[0])}, ${escapeHtml(msg.line)}`,
    body: `${orderItemsTable(order)}
      ${warrantyRefsHtml(order)}
      ${orderFooterHtml(order)}`,
    cta: { label: "Track your order", url },
  });

  return sendEmail({
    to: order.email,
    toName: order.name,
    subject: `${msg.subject} — ${site.name}`,
    html,
  });
}

/* ------------------------------------------------------------------ */
/* Account emails                                                     */
/* ------------------------------------------------------------------ */

export async function sendPasswordResetEmail(
  email: string,
  name: string | null,
  resetUrl: string
) {
  const html = emailLayout({
    preheader: "Reset your Olyss Gadget password",
    heading: "Reset your password",
    intro: `Hi ${escapeHtml(name?.split(" ")[0] ?? "there")}, we got a request to reset your ${escapeHtml(site.name)} password.`,
    body: `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#465063">Tap the button below to choose a new password. The link expires in 1 hour.</p>`,
    cta: { label: "Choose a new password", url: resetUrl },
    footnote: "If you did not ask for a reset, ignore this email — your password stays the same.",
  });
  return sendEmail({
    to: email,
    toName: name ?? undefined,
    subject: `Reset your ${site.name} password`,
    html,
  });
}

export async function sendWelcomeEmail(
  email: string,
  name: string | null,
  options: { includeRewards?: boolean } = {}
) {
  const html = emailLayout({
    preheader: `Welcome to ${site.name}`,
    heading: `Welcome to ${site.name}, ${escapeHtml(name?.split(" ")[0] ?? "friend")}!`,
    intro:
      "Your account is ready. Save your favourite gadgets, track orders and keep your warranty records in one place.",
    body: `<ul style="margin:0 0 8px;padding:0 0 0 18px;font-size:14px;line-height:1.8;color:#465063">
      <li>${escapeHtml(naming.wishlist)} — save gadgets and get price-drop alerts.</li>
      <li>Fast checkout with saved delivery details.</li>
      <li>Warranty records and invoices for every order.</li>
      ${options.includeRewards ? `<li>${escapeHtml(naming.rewards)} — earn points on every order.</li>` : ""}
    </ul>`,
    cta: { label: "Start shopping", url: `${site.origin}/shop` },
    footnote: `You're receiving this because you created an account at ${site.name}.`,
  });
  return sendEmail({
    to: email,
    toName: name ?? undefined,
    subject: `Welcome to ${site.name}`,
    html,
  });
}

/** Back-in-stock / price-drop alert email. */
export async function sendPriceAlertEmail(opts: {
  email: string;
  productName: string;
  productUrl: string;
  price: number;
  kind: "price_drop" | "back_in_stock";
}) {
  const html = emailLayout({
    preheader:
      opts.kind === "back_in_stock"
        ? `${opts.productName} is back in stock`
        : `${opts.productName} just dropped to ${naira(opts.price)}`,
    heading:
      opts.kind === "back_in_stock"
        ? "Good news — it's back in stock"
        : "Good news — the price just dropped",
    intro: `<strong>${escapeHtml(opts.productName)}</strong> is now ${naira(opts.price)} at ${escapeHtml(site.name)}.`,
    body: `<p style="margin:0;font-size:14px;line-height:1.6;color:#465063">Stock on popular gadgets moves fast. Tap below to grab it before it sells out again.</p>`,
    cta: { label: "View gadget", url: opts.productUrl },
    footnote: "You asked us to alert you about this gadget. One email, no spam.",
  });
  return sendEmail({
    to: opts.email,
    subject:
      opts.kind === "back_in_stock"
        ? `Back in stock: ${opts.productName} — ${site.name}`
        : `Price drop: ${opts.productName} now ${naira(opts.price)}`,
    html,
  });
}
