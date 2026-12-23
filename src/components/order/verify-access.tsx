import { Lock } from "lucide-react";

/** Shown on order pages until the visitor proves they own the order. */
export function VerifyAccess({
  message = "Enter the email or phone number you used on this order to view it.",
  hint,
}: {
  message?: string;
  hint?: string;
}) {
  return (
    <div className="mt-8 mx-auto max-w-md rounded-2xl border border-line bg-raised p-6 text-center shadow-card">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-accent-soft text-accent">
        <Lock className="h-5 w-5" aria-hidden />
      </span>
      <h1 className="mt-3 font-display text-xl font-extrabold text-ink">
        Confirm it&apos;s your order
      </h1>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{message}</p>
      <form method="get" className="mt-5 flex flex-col gap-2 text-left">
        <label
          htmlFor="order-contact"
          className="text-xs font-bold uppercase tracking-wide text-ink-2"
        >
          Email or phone number
        </label>
        <input
          id="order-contact"
          name="email"
          required
          autoComplete="email"
          placeholder="you@example.com or 0803 000 4411"
          className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        />
        <button
          type="submit"
          className="mt-1 h-11 rounded-xl bg-accent text-sm font-bold text-accent-contrast transition hover:bg-accent-strong"
        >
          View order
        </button>
      </form>
      {hint && <p className="mt-3 text-xs text-ink-3">{hint}</p>}
    </div>
  );
}
