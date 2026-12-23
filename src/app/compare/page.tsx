import type { Metadata } from "next";
import { CompareView } from "@/components/compare/compare-view";

export const metadata: Metadata = {
  title: "Compare gadgets",
  description:
    "Compare up to three gadgets side by side — price, condition, warranty, stock and key specs.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12">
      <header className="mt-4">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          Compare gadgets
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-2">
          Price, condition, warranty and key specs — side by side, up to three
          at a time.
        </p>
      </header>

      <CompareView />
    </div>
  );
}
