import type { ReactNode } from "react";

/** Shared header for trust, brand and guide pages. */
export function PageHeader({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <header className="mt-4 border-b border-line pb-6">
      <p className="text-xs font-bold uppercase tracking-widest text-accent">
        {eyebrow}
      </p>
      <h1 className="mt-1.5 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
        {title}
      </h1>
      {intro && (
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-2">
          {intro}
        </p>
      )}
    </header>
  );
}

/** Long-form copy styles (brand pages, guides, policies). */
export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 space-y-4 text-[0.95rem] leading-relaxed text-ink-2 [&_a]:font-semibold [&_a]:text-accent [&_a:hover]:underline [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mt-5 [&_h3]:font-display [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-ink [&_li]:leading-relaxed [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_p]:leading-relaxed [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
      {children}
    </div>
  );
}

/** A raised card used to break up policy pages. */
export function InfoCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-line bg-raised p-5">
      <h2 className="font-display text-base font-bold text-ink">{title}</h2>
      <div className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink-2 [&_a]:font-semibold [&_a]:text-accent [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </div>
  );
}
