"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CreditCard,
  Lock,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import Image from "next/image";
import { CheckoutStepper } from "@/components/checkout/checkout-stepper";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { useCart, cartSubtotal } from "@/lib/store/cart";
import { useHydrated } from "@/lib/store/hydrated";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/site";
import { cn, naira } from "@/lib/utils";

export type CheckoutZone = {
  id: string;
  name: string;
  fee: number;
  eta: string;
  cutoff: string | null;
  cod: boolean;
};

export type CheckoutDefaults = {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  landmark?: string;
  zoneId?: string;
};

const STEPS = ["Details", "Delivery", "Payment", "Review"] as const;

const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function CheckoutFlow({
  zones,
  defaults,
  signedIn,
  paystackReady,
}: {
  zones: CheckoutZone[];
  defaults: CheckoutDefaults;
  signedIn: boolean;
  paystackReady: boolean;
}) {
  const hydrated = useHydrated();
  const router = useRouter();
  const items = useCart((s) => s.items);
  const promoCode = useCart((s) => s.promoCode);
  const promoDiscount = useCart((s) => s.promoDiscount);
  const clear = useCart((s) => s.clear);

  const [step, setStep] = useState(0);
  const [name, setName] = useState(defaults.name ?? "");
  const [email, setEmail] = useState(defaults.email ?? "");
  const [phone, setPhone] = useState(defaults.phone ?? "");
  const [zoneId, setZoneId] = useState(defaults.zoneId ?? zones[0]?.id ?? "");
  const [address, setAddress] = useState(defaults.address ?? "");
  const [landmark, setLandmark] = useState(defaults.landmark ?? "");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"paystack" | "pay_on_delivery">(
    "paystack"
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const subtotal = cartSubtotal(items);
  const discount = Math.min(promoDiscount, subtotal);
  const discounted = Math.max(0, subtotal - discount);
  const zone = zones.find((z) => z.id === zoneId) ?? zones[0];
  const pickup = zone?.id === "pickup";

  const deliveryFee = useMemo(() => {
    if (!zone || pickup || zone.fee === 0) return 0;
    return discounted >= FREE_DELIVERY_THRESHOLD ? 0 : zone.fee;
  }, [zone, pickup, discounted]);

  const total = discounted + deliveryFee;

  if (!hydrated) {
    return (
      <div className="mt-8 animate-pulse rounded-2xl border border-line bg-raised p-6">
        <div className="h-5 w-40 rounded bg-chip" />
        <div className="mt-4 h-11 w-full rounded-xl bg-chip" />
        <div className="mt-3 h-11 w-full rounded-xl bg-chip" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-line bg-raised px-6 py-12 text-center">
        <h2 className="font-display text-lg font-bold text-ink">
          Nothing to check out yet
        </h2>
        <p className="mt-1 text-sm text-ink-2">
          Add a gadget to your cart and come back to complete your order.
        </p>
        <Link
          href="/shop"
          className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-accent px-6 text-sm font-bold text-accent-contrast"
        >
          Browse gadgets
        </Link>
      </div>
    );
  }

  function validateStep(current: number): string | null {
    if (current === 0) {
      if (name.trim().length < 2) return "Enter your full name";
      if (!EMAIL_RE.test(email.trim())) return "Enter a valid email address";
      if (!PHONE_RE.test(phone.trim()))
        return "Enter a valid phone number (e.g. 0803 000 4411)";
    }
    if (current === 1) {
      if (!zone) return "Choose a delivery option";
      if (!pickup && address.trim().length < 6)
        return "Enter your delivery address (street, area, city)";
    }
    if (current === 2) {
      if (paymentMethod === "pay_on_delivery" && !zone?.cod) {
        return "Pay on delivery is only available in selected Lagos areas";
      }
    }
    return null;
  }

  function next() {
    const problem = validateStep(step);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  function back() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  async function placeOrder() {
    for (let i = 0; i < STEPS.length - 1; i++) {
      const problem = validateStep(i);
      if (problem) {
        setStep(i);
        setError(problem);
        return;
      }
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantKey === "base" ? null : i.variantKey,
            qty: i.qty,
          })),
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          zoneId: zone!.id,
          address: address.trim(),
          landmark: landmark.trim(),
          note: note.trim(),
          paymentMethod,
          promoCode: promoCode || null,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        redirectUrl?: string;
        orderNumber?: string;
        email?: string;
        reference?: string;
      } | null;

      if (!res.ok || !data?.ok || !data.redirectUrl) {
        setError(data?.error ?? "We could not place your order. Please try again.");
        setSubmitting(false);
        return;
      }

      if (paymentMethod === "pay_on_delivery") {
        // The order is confirmed immediately — safe to empty the cart.
        clear();
      } else {
        // Online payment: keep the cart until Paystack confirms. Remember the
        // order so we can settle it (and clear the cart) when you return.
        try {
          sessionStorage.setItem(
            "olyss-pending-payment",
            JSON.stringify({
              orderNumber: data.orderNumber ?? "",
              email: data.email ?? email.trim(),
              reference: data.reference ?? "",
              at: Date.now(),
            })
          );
        } catch {
          /* storage unavailable — cart simply stays until settled manually */
        }
      }
      if (data.redirectUrl.startsWith("http")) {
        window.location.href = data.redirectUrl;
      } else {
        router.push(data.redirectUrl);
      }
    } catch {
      setError("Network problem. Check your connection and try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      {/* Main column */}
      <section className="rounded-2xl border border-line bg-raised p-4 sm:p-6">
        <CheckoutStepper steps={[...STEPS]} current={step} />

        <div className="mt-6">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Contact details
                </h2>
                <p className="mt-0.5 text-sm text-ink-2">
                  We send your receipt, warranty details and delivery updates here.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="co-name" required className="sm:col-span-2">
                  <Input
                    id="co-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    placeholder="e.g. Adaeze Okafor"
                  />
                </Field>
                <Field label="Email" htmlFor="co-email" required>
                  <Input
                    id="co-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    placeholder="you@example.com"
                  />
                </Field>
                <Field label="Phone / WhatsApp" htmlFor="co-phone" required>
                  <Input
                    id="co-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    placeholder="0803 000 4411"
                  />
                </Field>
              </div>
              {!signedIn && (
                <p className="rounded-xl bg-sunken px-3 py-2.5 text-xs leading-relaxed text-ink-2">
                  Checking out as a guest — no account needed.{" "}
                  <Link
                    href="/login?callbackUrl=/checkout"
                    className="font-semibold text-accent hover:underline"
                  >
                    Sign in
                  </Link>{" "}
                  to use saved addresses and keep your order history together.
                </p>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Delivery method
                </h2>
                <p className="mt-0.5 text-sm text-ink-2">
                  Same-day in Lagos before cutoff, nationwide courier in 2–4 days,
                  or pick up from our store.
                </p>
              </div>
              <fieldset className="grid gap-2">
                <legend className="sr-only">Delivery method</legend>
                {zones.map((z) => {
                  const active = zoneId === z.id;
                  const fee = z.id === "pickup" || z.fee === 0
                    ? 0
                    : discounted >= FREE_DELIVERY_THRESHOLD
                      ? 0
                      : z.fee;
                  return (
                    <label
                      key={z.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition",
                        active
                          ? "border-accent bg-accent-soft"
                          : "border-line bg-surface hover:border-line-strong"
                      )}
                    >
                      <input
                        type="radio"
                        name="zone"
                        value={z.id}
                        checked={active}
                        onChange={() => {
                          setZoneId(z.id);
                          if (!z.cod) setPaymentMethod("paystack");
                        }}
                        className="mt-1 h-4 w-4 accent-[var(--accent)]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
                          {z.id === "pickup" ? (
                            <Store className="h-4 w-4 text-accent" aria-hidden />
                          ) : (
                            <Truck className="h-4 w-4 text-accent" aria-hidden />
                          )}
                          {z.name}
                        </span>
                        <span className="mt-0.5 block text-xs text-ink-2">
                          {z.eta}
                          {z.cutoff ? ` · order before ${z.cutoff}` : ""}
                          {z.cod ? " · pay on delivery available" : ""}
                        </span>
                      </span>
                      <span className="tnum shrink-0 text-sm font-bold text-ink">
                        {fee === 0 ? "Free" : naira(fee)}
                      </span>
                    </label>
                  );
                })}
              </fieldset>

              {pickup ? (
                <p className="rounded-xl bg-sunken px-3 py-2.5 text-xs leading-relaxed text-ink-2">
                  Pickup address: 14 Adeola Odeku Street, Victoria Island, Lagos.
                  We will message you when your order is ready — usually within 2 hours.
                </p>
              ) : (
                <div className="grid gap-4">
                  <Field
                    label="Delivery address"
                    htmlFor="co-address"
                    required
                    hint="Street, area and city. Include estate or building name if it helps your rider."
                  >
                    <Textarea
                      id="co-address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      autoComplete="street-address"
                      placeholder="e.g. 12B Admiralty Way, Lekki Phase 1, Lagos"
                      className="min-h-20"
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nearest landmark" htmlFor="co-landmark">
                      <Input
                        id="co-landmark"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="e.g. Beside First Bank"
                      />
                    </Field>
                    <Field label="Order note (optional)" htmlFor="co-note">
                      <Input
                        id="co-note"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="e.g. Call when you arrive"
                      />
                    </Field>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Payment</h2>
                <p className="mt-0.5 text-sm text-ink-2">
                  All prices are in Naira. Paystack handles cards, bank transfer and
                  USSD securely.
                </p>
              </div>
              <fieldset className="grid gap-2">
                <legend className="sr-only">Payment method</legend>
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition",
                    paymentMethod === "paystack"
                      ? "border-accent bg-accent-soft"
                      : "border-line bg-surface hover:border-line-strong"
                  )}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="paystack"
                    checked={paymentMethod === "paystack"}
                    onChange={() => setPaymentMethod("paystack")}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
                      <CreditCard className="h-4 w-4 text-accent" aria-hidden />
                      Pay online with Paystack
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-2">
                      Card, bank transfer or USSD. You will finish payment on
                      Paystack&apos;s secure page.
                    </span>
                  </span>
                </label>
                <label
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3.5 transition",
                    !zone?.cod
                      ? "cursor-not-allowed border-line bg-surface opacity-55"
                      : paymentMethod === "pay_on_delivery"
                        ? "cursor-pointer border-accent bg-accent-soft"
                        : "cursor-pointer border-line bg-surface hover:border-line-strong"
                  )}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="pay_on_delivery"
                    disabled={!zone?.cod}
                    checked={paymentMethod === "pay_on_delivery"}
                    onChange={() => setPaymentMethod("pay_on_delivery")}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
                      <Banknote className="h-4 w-4 text-success" aria-hidden />
                      Pay on delivery
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-2">
                      {zone?.cod
                        ? "Selected Lagos areas only. Have the exact amount ready when your rider arrives."
                        : "Only available for selected Lagos delivery areas. Choose a Lagos address to use it."}
                    </span>
                  </span>
                </label>
              </fieldset>
              {paymentMethod === "paystack" && !paystackReady && (
                <p className="rounded-xl bg-warning-soft px-3 py-2.5 text-xs leading-relaxed font-medium text-warning">
                  Paystack keys are not set on this store yet, so payment will be
                  simulated locally. Add PAYSTACK_SECRET_KEY to take real payments.
                </p>
              )}
              <p className="flex items-start gap-2 text-xs text-ink-3">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                We never see or store your card details. Paystack is PCI-DSS
                certified.
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Review your order
                </h2>
                <p className="mt-0.5 text-sm text-ink-2">
                  Check everything is correct, then place your order.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-surface p-3.5 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-3">
                    Contact
                  </p>
                  <p className="mt-1 font-semibold text-ink">{name}</p>
                  <p className="text-ink-2">{email}</p>
                  <p className="text-ink-2">{phone}</p>
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="mt-2 text-xs font-semibold text-accent hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <div className="rounded-xl border border-line bg-surface p-3.5 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-3">
                    Delivery
                  </p>
                  <p className="mt-1 font-semibold text-ink">{zone?.name}</p>
                  <p className="text-ink-2">
                    {pickup ? "Pick up at our Victoria Island store" : address}
                  </p>
                  <p className="text-xs text-ink-3">{zone?.eta}</p>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="mt-2 text-xs font-semibold text-accent hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <div className="rounded-xl border border-line bg-surface p-3.5 text-sm sm:col-span-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-3">
                    Payment
                  </p>
                  <p className="mt-1 font-semibold text-ink">
                    {paymentMethod === "paystack"
                      ? "Pay online with Paystack (card, bank transfer, USSD)"
                      : "Pay on delivery"}
                  </p>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="mt-2 text-xs font-semibold text-accent hover:underline"
                  >
                    Edit
                  </button>
                </div>
              </div>

              <ul className="divide-y divide-line rounded-xl border border-line">
                {items.map((item) => (
                  <li key={item.key} className="flex items-center gap-3 p-3">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-sunken">
                      <Image
                        src={item.image}
                        alt=""
                        fill
                        sizes="56px"
                        className="object-contain p-1"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {item.name}
                      </span>
                      <span className="block text-xs text-ink-2">
                        {item.variantLabel} · Qty {item.qty}
                      </span>
                    </span>
                    <span className="tnum text-sm font-bold text-ink">
                      {naira(item.price * item.qty)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm font-semibold text-danger"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          {step > 0 ? (
            <Button variant="ghost" onClick={back} disabled={submitting}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back
            </Button>
          ) : (
            <Link
              href="/cart"
              className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-ink-2 transition hover:bg-sunken hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Cart
            </Link>
          )}

          {step < STEPS.length - 1 ? (
            <Button onClick={next}>
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          ) : (
            <Button
              size="lg"
              variant="deal"
              onClick={placeOrder}
              loading={submitting}
              disabled={submitting}
            >
              {submitting
                ? "Placing order…"
                : paymentMethod === "paystack"
                  ? `Pay ${naira(total)}`
                  : `Place order · ${naira(total)}`}
            </Button>
          )}
        </div>
      </section>

      {/* Summary */}
      <aside className="h-fit space-y-4 rounded-2xl border border-line bg-raised p-4 lg:sticky lg:top-20">
        <h2 className="font-display text-base font-bold text-ink">Order summary</h2>
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li key={item.key} className="flex items-start justify-between gap-3 text-sm">
              <span className="min-w-0 text-ink-2">
                <span className="block truncate font-semibold text-ink">
                  {item.name}
                </span>
                <span className="text-xs">
                  {item.variantLabel} × {item.qty}
                </span>
              </span>
              <span className="tnum shrink-0 font-semibold text-ink">
                {naira(item.price * item.qty)}
              </span>
            </li>
          ))}
        </ul>
        <div className="space-y-1.5 border-t border-line pt-3 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-ink-2">Subtotal</span>
            <span className="tnum font-semibold text-ink">{naira(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between gap-3">
              <span className="text-ink-2">
                Promo {promoCode ? `(${promoCode})` : ""}
              </span>
              <span className="tnum font-semibold text-success">− {naira(discount)}</span>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <span className="text-ink-2">Delivery</span>
            <span className="tnum font-semibold text-ink">
              {deliveryFee === 0 ? "Free" : naira(deliveryFee)}
            </span>
          </div>
          {deliveryFee > 0 && discounted < FREE_DELIVERY_THRESHOLD && (
            <p className="text-xs text-ink-3">
              Add {naira(FREE_DELIVERY_THRESHOLD - discounted)} more for free delivery.
            </p>
          )}
          <div className="flex justify-between gap-3 border-t border-line pt-2">
            <span className="font-semibold text-ink">Total</span>
            <span className="tnum font-display text-lg font-extrabold text-ink">
              {naira(total)}
            </span>
          </div>
        </div>
        <p className="flex items-start gap-2 rounded-xl bg-sunken px-3 py-2.5 text-xs leading-relaxed text-ink-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
          Genuine product guarantee. Warranty and invoice issued with every order.
        </p>
        <p className="text-center text-xs text-ink-3">
          Need help? <Link href="/contact" className="font-semibold text-accent hover:underline">Contact us</Link> or{" "}
          <Link href="/faq" className="font-semibold text-accent hover:underline">
            read the FAQ
          </Link>
          .
        </p>
      </aside>
    </div>
  );
}
