"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

/** Track Order form — order number plus the email or phone used to buy. */
export function TrackForm() {
  const router = useRouter();
  const [number, setNumber] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = number.trim().toUpperCase().replace(/\s+/g, "");
    if (cleaned.length < 4) {
      setError("Enter your order number (for example OL-ABC1234)");
      return;
    }
    if (contact.trim().length < 5) {
      setError("Enter the email or phone number you used on the order");
      return;
    }
    setError(null);
    setLoading(true);
    router.push(
      `/order/${encodeURIComponent(cleaned)}?email=${encodeURIComponent(contact.trim())}`
    );
  }

  return (
    <form
      onSubmit={submit}
      className="mt-6 space-y-4 rounded-2xl border border-line bg-raised p-5 shadow-card"
    >
      <div className="flex items-center gap-2">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-soft text-accent">
          <PackageSearch className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 className="font-display text-base font-bold text-ink">
            Track your order
          </h2>
          <p className="text-xs text-ink-2">
            See status, delivery estimate, invoice and warranty card.
          </p>
        </div>
      </div>

      <Field label="Order number" htmlFor="track-number" required hint="It looks like OL-XXXXXXX and is in your confirmation email.">
        <Input
          id="track-number"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="OL-ABC1234"
          autoCapitalize="characters"
          autoComplete="off"
        />
      </Field>
      <Field label="Email or phone" htmlFor="track-contact" required>
        <Input
          id="track-contact"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="you@example.com or 0803 000 4411"
        />
      </Field>

      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Track order
      </Button>
    </form>
  );
}
