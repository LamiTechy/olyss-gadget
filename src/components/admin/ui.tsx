import type { ReactNode } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminNotice({
  ok,
  error,
}: {
  ok?: string;
  error?: string;
}) {
  if (!ok && !error) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={cn(
        "mb-4 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold",
        error
          ? "border-danger/30 bg-danger-soft text-danger"
          : "border-success/30 bg-success-soft text-success"
      )}
    >
      {error ? (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      )}
      <span>{error ?? ok}</span>
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-line bg-raised p-4 shadow-card sm:p-5",
        className
      )}
    >
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && (
              <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
            )}
            {description && (
              <p className="mt-0.5 text-sm text-ink-2">{description}</p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export const submitClass =
  "inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-accent px-3.5 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong disabled:opacity-55";

export const smallInputClass =
  "h-9 w-full rounded-lg border border-line bg-raised px-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

export const smallLabelClass =
  "block text-[0.68rem] font-bold uppercase tracking-wide text-ink-2";

export const ghostBtnClass =
  "inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-ink transition hover:bg-sunken";

export const dangerBtnClass =
  "inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-danger/40 px-3 text-sm font-semibold text-danger transition hover:bg-danger-soft";

export function pickParam(
  sp: Record<string, string | string[] | undefined>,
  key: string
) {
  const v = sp[key];
  return (Array.isArray(v) ? v[0] : v) ?? "";
}
