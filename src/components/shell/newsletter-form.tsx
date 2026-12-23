"use client";

import { useState } from "react";
import { Mail } from "lucide-react";

/** Footer newsletter sign-up — syncs to the Brevo list. */
export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [text, setText] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
      } | null;
      if (res.ok && data?.ok) {
        setState("done");
        setText(data.message ?? "You're on the list.");
      } else {
        setState("error");
        setText(data?.error ?? "Could not sign you up. Please try again.");
      }
    } catch {
      setState("error");
      setText("Network problem. Please try again.");
    }
  }

  if (state === "done") {
    return (
      <p role="status" className="rounded-xl bg-success/15 px-3 py-2.5 text-sm font-semibold text-success">
        {text}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Mail
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
            aria-hidden
          />
          <input
            id="newsletter-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-10 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </div>
        <button
          type="submit"
          disabled={state === "loading"}
          className="h-10 shrink-0 rounded-xl bg-accent px-4 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong disabled:opacity-60"
        >
          {state === "loading" ? "…" : "Join"}
        </button>
      </div>
      {state === "error" && (
        <p role="alert" className="text-xs font-semibold text-danger">
          {text}
        </p>
      )}
    </form>
  );
}
