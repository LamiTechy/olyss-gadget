import type { Metadata } from "next";
import { FinderQuiz } from "@/components/finder/finder-quiz";
import { naming } from "@/lib/site";

export const metadata: Metadata = {
  title: naming.finder,
  description:
    "Answer four quick questions and get three genuine gadgets that fit your budget, use, brand and condition — picked from live Olyss Gadget stock.",
  alternates: { canonical: "/finder" },
};

export default function FinderPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-12">
      <header className="mt-4">
        <p className="text-xs font-bold uppercase tracking-widest text-accent">
          {naming.finder}
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-ink">
          Find the right gadget in 30 seconds
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">
          Tell us your budget, what you use your phone for, your favourite brand
          and the condition you are comfortable with. We&apos;ll pick three
          gadgets from live stock and explain why each one suits you.
        </p>
      </header>
      <FinderQuiz />
    </div>
  );
}
