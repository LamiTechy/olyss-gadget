"use client";

import { useState } from "react";
import { Camera, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { uploadImage } from "@/lib/upload-client";
import { whatsappLink } from "@/lib/utils";
import { site, naming } from "@/lib/site";

const CONDITION_OPTIONS = [
  { value: "new", label: "Like new — no marks" },
  { value: "open_box", label: "Excellent — tiny micro-scratches" },
  { value: "uk_used", label: "Good — visible wear, works fine" },
  { value: "refurbished", label: "Fair — scratches or dents" },
];

/** Swap & Upgrade — trade-in quote request. */
export function SwapForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [deviceModel, setDeviceModel] = useState("");
  const [storage, setStorage] = useState("");
  const [condition, setCondition] = useState("uk_used");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [text, setText] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadNote(null);
    const room = 4 - photos.length;
    for (const file of Array.from(files).slice(0, Math.max(0, room))) {
      const result = await uploadImage(file, "trade-in");
      if (result.ok) {
        setPhotos((p) => [...p, result.url].slice(0, 4));
      } else {
        setUploadNote(result.error);
      }
    }
    setUploading(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    try {
      const res = await fetch("/api/trade-ins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          whatsapp: whatsapp || undefined,
          deviceModel,
          storage: storage || undefined,
          condition,
          description: description || undefined,
          photos: photos.length ? photos : undefined,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        setState("error");
        setText(data?.error ?? "Could not send your request. Please try again.");
      } else {
        setState("done");
        setText(data.message ?? "Request sent!");
      }
    } catch {
      setState("error");
      setText("Network problem. Check your connection and try again.");
    }
  }

  if (state === "done") {
    return (
      <div className="rounded-2xl border border-success/30 bg-success-soft p-6 text-center">
        <h2 className="font-display text-xl font-extrabold text-ink">
          Request sent!
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-2">
          {text} We&apos;ll review your device and reply with an offer you can put
          toward any gadget in the store.
        </p>
        <a
          href={whatsappLink(
            site.contact.whatsapp,
            `Hi ${site.shortName}, I just sent a ${naming.swap} request for my ${deviceModel}.`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex h-11 items-center rounded-xl bg-success px-5 text-sm font-bold text-ink transition hover:brightness-105"
        >
          Continue on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-5 rounded-2xl border border-line bg-raised p-4 shadow-card sm:p-6"
    >
      <div>
        <h2 className="font-display text-lg font-bold text-ink">
          Tell us about your old device
        </h2>
        <p className="mt-0.5 text-sm text-ink-2">
          The more detail and photos you share, the faster we can quote a fair price.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="swap-name" required>
          <Input id="swap-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} autoComplete="name" />
        </Field>
        <Field label="Phone" htmlFor="swap-phone" required>
          <Input id="swap-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" placeholder="0803 000 4411" />
        </Field>
        <Field label="WhatsApp (if different)" htmlFor="swap-whatsapp">
          <Input id="swap-whatsapp" type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="Optional" />
        </Field>
        <Field label="Device model" htmlFor="swap-model" required>
          <Input id="swap-model" value={deviceModel} onChange={(e) => setDeviceModel(e.target.value)} required placeholder="e.g. iPhone 13 Pro" maxLength={100} />
        </Field>
        <Field label="Storage" htmlFor="swap-storage">
          <Select id="swap-storage" value={storage} onChange={(e) => setStorage(e.target.value)}>
            <option value="">Select storage</option>
            <option value="64GB">64GB</option>
            <option value="128GB">128GB</option>
            <option value="256GB">256GB</option>
            <option value="512GB">512GB</option>
            <option value="1TB">1TB</option>
            <option value="Other">Other / not sure</option>
          </Select>
        </Field>
        <Field label="Condition" htmlFor="swap-condition" required>
          <Select id="swap-condition" value={condition} onChange={(e) => setCondition(e.target.value)}>
            {CONDITION_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        label="Anything else we should know?"
        htmlFor="swap-description"
        hint="Battery health, network unlocked, iCloud / Google account removed, scratches, which gadget you want next."
      >
        <Textarea
          id="swap-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={800}
          placeholder="e.g. Battery health 89%, UK used, no scratches, iCloud signed out. I want to upgrade to an iPhone 15."
        />
      </Field>

      <div>
        <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-2">
          <Camera className="h-3.5 w-3.5 text-accent" aria-hidden />
          Photos (optional, up to 4)
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {photos.map((url) => (
            <span key={url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="Device photo" className="h-20 w-20 rounded-xl object-cover" />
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
          {photos.length < 4 && (
            <label className="inline-flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-strong text-ink-3 transition hover:border-accent hover:text-accent">
              <Upload className="h-5 w-5" aria-hidden />
              <span className="text-[0.65rem] font-semibold">
                {uploading ? "Uploading…" : "Add photo"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                className="sr-only"
                disabled={uploading}
                multiple
                onChange={(e) => void onFiles(e.target.files)}
              />
            </label>
          )}
        </div>
        {uploadNote && <p className="mt-1.5 text-xs text-ink-3">{uploadNote}</p>}
      </div>

      {state === "error" && (
        <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm font-semibold text-danger">
          {text}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full sm:w-auto" loading={state === "loading"} disabled={uploading}>
        Request my quote
      </Button>
      <p className="text-xs text-ink-3">
        No obligation. We only make an offer after reviewing your details, and you
        can accept or decline. IMEI and account locks are checked in store before
        we pay.
      </p>
    </form>
  );
}
