"use client";

import { useEffect, useState } from "react";
import { Bell, CalendarClock, Star, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { useRecent } from "@/lib/store/saved";
import { uploadImage } from "@/lib/upload-client";
import { naira } from "@/lib/utils";
import type { ProductCardData } from "@/lib/catalogue";

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean;
    message?: string;
    error?: string;
  } | null;
  return {
    ok: res.ok && Boolean(data?.ok),
    message: data?.message ?? "",
    error: data?.error ?? "Something went wrong. Please try again.",
  };
}

/* ------------------------------------------------------------------ */
/* Back-in-stock alert                                                */
/* ------------------------------------------------------------------ */

export function StockAlertForm({ productId }: { productId: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [text, setText] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    const result = await postJson("/api/alerts", { kind: "stock", productId, email });
    if (result.ok) {
      setState("done");
      setText(result.message || "We'll let you know when it's back.");
    } else {
      setState("error");
      setText(result.error);
    }
  }

  if (state === "done") {
    return (
      <p role="status" className="rounded-xl bg-success-soft px-3 py-2.5 text-sm font-semibold text-success">
        {text}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-surface p-3">
      <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
        <Bell className="h-4 w-4 text-deal" aria-hidden />
        Notify me when it&apos;s back in stock
      </p>
      <div className="mt-2 flex gap-2">
        <label htmlFor="stock-alert-email" className="sr-only">
          Email address
        </label>
        <Input
          id="stock-alert-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="h-10"
        />
        <Button type="submit" variant="deal" loading={state === "loading"} className="shrink-0">
          Notify me
        </Button>
      </div>
      {state === "error" && (
        <p role="alert" className="mt-2 text-xs font-semibold text-danger">
          {text}
        </p>
      )}
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Price-drop alert                                                   */
/* ------------------------------------------------------------------ */

export function PriceDropAlert({ productId, price }: { productId: string; price: number }) {
  const [email, setEmail] = useState("");
  const [target, setTarget] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [text, setText] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    const targetNumber = target.trim() ? Number(target.replace(/[^\d]/g, "")) : undefined;
    const result = await postJson("/api/alerts", {
      kind: "price",
      productId,
      email,
      targetPrice: targetNumber && targetNumber > 0 ? targetNumber : undefined,
    });
    if (result.ok) {
      setState("done");
      setText(result.message || "We'll tell you when the price drops.");
    } else {
      setState("error");
      setText(result.error);
    }
  }

  if (state === "done") {
    return (
      <p role="status" className="rounded-xl bg-success-soft px-3 py-2.5 text-sm font-semibold text-success">
        {text}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-raised p-4">
      <p className="text-sm font-bold text-ink">Price drop alert</p>
      <p className="mt-0.5 text-xs text-ink-2">
        Leave your email and we&apos;ll tell you if this gadget drops below {naira(price)}.
      </p>
      <div className="mt-2.5 grid gap-2 sm:grid-cols-[1fr_170px_auto]">
        <div>
          <label htmlFor="price-alert-email" className="sr-only">
            Email address
          </label>
          <Input
            id="price-alert-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-10"
          />
        </div>
        <div>
          <label htmlFor="price-alert-target" className="sr-only">
            Target price (optional)
          </label>
          <Input
            id="price-alert-target"
            inputMode="numeric"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Target price (optional)"
            className="tnum h-10"
          />
        </div>
        <Button type="submit" variant="secondary" loading={state === "loading"}>
          Alert me
        </Button>
      </div>
      {state === "error" && (
        <p role="alert" className="mt-2 text-xs font-semibold text-danger">
          {text}
        </p>
      )}
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Instalment plan request                                            */
/* ------------------------------------------------------------------ */

export function InstalmentRequest({
  productId,
  productName,
  price,
}: {
  productId: string;
  productName: string;
  price: number;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [duration, setDuration] = useState("6");
  const [budget, setBudget] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [text, setText] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    const monthlyBudget = budget.trim() ? Number(budget.replace(/[^\d]/g, "")) : undefined;
    const result = await postJson("/api/instalment", {
      productId,
      productName,
      name,
      phone,
      email,
      durationMonths: Number(duration),
      monthlyBudget: monthlyBudget && monthlyBudget > 0 ? monthlyBudget : undefined,
    });
    if (result.ok) {
      setState("done");
      setText(result.message || "Request received.");
    } else {
      setState("error");
      setText(result.error);
    }
  }

  const perMonth = Math.ceil(price / Number(duration));

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setState("idle");
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
      >
        <CalendarClock className="h-4 w-4" aria-hidden />
        Request an instalment plan
      </button>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Request an instalment plan"
        description={`${productName} · ${naira(price)}`}
      >
        {state === "done" ? (
          <div className="p-6 text-center">
            <p className="font-display text-lg font-bold text-ink">Request received</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">{text}</p>
            <Button className="mt-4" onClick={() => setOpen(false)}>
              Close
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 p-4">
            <p className="rounded-xl bg-sunken px-3 py-2.5 text-xs leading-relaxed text-ink-2">
              Spread the cost over {duration} months — about{" "}
              <strong className="tnum text-ink">{naira(perMonth)}/month</strong>. An
              Olyss adviser will call you to agree the plan. Approval is manual and
              subject to checks.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="inst-name" required>
                <Input id="inst-name" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
              </Field>
              <Field label="Phone / WhatsApp" htmlFor="inst-phone" required>
                <Input id="inst-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" placeholder="0803 000 4411" />
              </Field>
              <Field label="Email (optional)" htmlFor="inst-email">
                <Input id="inst-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </Field>
              <Field label="Monthly budget (optional)" htmlFor="inst-budget">
                <Input id="inst-budget" inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 80000" className="tnum" />
              </Field>
              <Field label="Plan length" htmlFor="inst-duration" className="sm:col-span-2">
                <Select id="inst-duration" value={duration} onChange={(e) => setDuration(e.target.value)}>
                  <option value="3">3 months</option>
                  <option value="6">6 months</option>
                  <option value="12">12 months</option>
                </Select>
              </Field>
            </div>
            {state === "error" && (
              <p role="alert" className="text-sm font-semibold text-danger">
                {text}
              </p>
            )}
            <Button type="submit" size="lg" className="w-full" loading={state === "loading"}>
              Send request
            </Button>
          </form>
        )}
      </Sheet>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q&A                                                                */
/* ------------------------------------------------------------------ */

export function QuestionForm({ productId }: { productId: string }) {
  const [question, setQuestion] = useState("");
  const [askedBy, setAskedBy] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [text, setText] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    const result = await postJson("/api/questions", { productId, question, askedBy });
    if (result.ok) {
      setState("done");
      setText(result.message || "Question sent.");
      setQuestion("");
    } else {
      setState("error");
      setText(result.error);
    }
  }

  if (state === "done") {
    return (
      <p role="status" className="rounded-xl bg-success-soft px-3 py-2.5 text-sm font-semibold text-success">
        {text}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-line bg-raised p-4">
      <p className="text-sm font-bold text-ink">Ask a question</p>
      <Field label="Your question" htmlFor="qa-question" required>
        <Textarea
          id="qa-question"
          required
          minLength={6}
          maxLength={400}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. Does this come with a charger in the box?"
          className="min-h-20"
        />
      </Field>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <Field label="Your name (optional)" htmlFor="qa-name" className="flex-1">
          <Input id="qa-name" value={askedBy} onChange={(e) => setAskedBy(e.target.value)} maxLength={60} />
        </Field>
        <Button type="submit" loading={state === "loading"} className="shrink-0">
          Send question
        </Button>
      </div>
      {state === "error" && (
        <p role="alert" className="text-xs font-semibold text-danger">
          {text}
        </p>
      )}
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Review form (with photos)                                          */
/* ------------------------------------------------------------------ */

export function ReviewForm({ productId }: { productId: string }) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [text, setText] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadNote(null);
    const room = 3 - photos.length;
    for (const file of Array.from(files).slice(0, Math.max(0, room))) {
      const result = await uploadImage(file, "review");
      if (result.ok) {
        setPhotos((p) => [...p, result.url].slice(0, 3));
      } else {
        setUploadNote(result.error);
      }
    }
    setUploading(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    const result = await postJson("/api/reviews", {
      productId,
      authorName: name,
      authorLocation: location || undefined,
      rating,
      title: title || undefined,
      body,
      photos: photos.length ? photos : undefined,
    });
    if (result.ok) {
      setState("done");
      setText(result.message || "Thanks for your review!");
    } else {
      setState("error");
      setText(result.error);
    }
  }

  if (state === "done") {
    return (
      <p role="status" className="rounded-xl bg-success-soft px-3 py-2.5 text-sm font-semibold text-success">
        {text}
      </p>
    );
  }

  return (
    <details className="rounded-2xl border border-line bg-raised">
      <summary className="cursor-pointer select-none px-4 py-3 text-sm font-bold text-ink">
        Write a review
      </summary>
      <form onSubmit={submit} className="space-y-4 border-t border-line p-4">
        <fieldset>
          <legend className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-2">
            Your rating
          </legend>
          <div className="flex gap-1" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => setRating(n)}
                className="rounded-md p-0.5"
              >
                <Star
                  className={
                    n <= rating
                      ? "h-6 w-6 fill-warning text-warning"
                      : "h-6 w-6 text-line-strong"
                  }
                  aria-hidden
                />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="rev-name" required>
            <Input id="rev-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} />
          </Field>
          <Field label="City / area (optional)" htmlFor="rev-location">
            <Input id="rev-location" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={60} placeholder="e.g. Lekki, Lagos" />
          </Field>
        </div>
        <Field label="Headline (optional)" htmlFor="rev-title">
          <Input id="rev-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Sum it up in a few words" />
        </Field>
        <Field label="Your review" htmlFor="rev-body" required>
          <Textarea
            id="rev-body"
            required
            minLength={10}
            maxLength={1200}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="How is the phone? Battery, camera, delivery — tell other buyers what matters."
          />
        </Field>
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-2">
            Photos (optional, up to 3)
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {photos.map((url) => (
              <span key={url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="Review photo" className="h-16 w-16 rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotos((p) => p.filter((x) => x !== url))}
                  aria-label="Remove photo"
                  className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-inverse text-ink-inverse"
                >
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </span>
            ))}
            {photos.length < 3 && (
              <label className="inline-flex h-16 w-16 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-line-strong text-ink-3 transition hover:border-accent hover:text-accent">
                <Upload className="h-4 w-4" aria-hidden />
                <span className="text-[0.6rem] font-semibold">
                  {uploading ? "…" : "Add"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => void onFiles(e.target.files)}
                />
              </label>
            )}
          </div>
          {uploadNote && (
            <p className="mt-1.5 text-xs text-ink-3">{uploadNote}</p>
          )}
        </div>
        {state === "error" && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {text}
          </p>
        )}
        <Button type="submit" loading={state === "loading"} disabled={uploading}>
          Submit review
        </Button>
        <p className="text-xs text-ink-3">
          Reviews are checked before they appear. We never edit your words.
        </p>
      </form>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/* Recently viewed (offline-friendly)                                 */
/* ------------------------------------------------------------------ */

export function TrackRecent({ product }: { product: ProductCardData }) {
  const push = useRecent((s) => s.push);

  useEffect(() => {
    push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      image: product.images[0]?.url ?? "/icon-192.png",
      price: product.price,
      category: product.categorySlug,
      condition: product.condition,
    });
  }, [product, push]);

  return null;
}
