"use client";

import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { useCompare } from "@/lib/store/saved";
import { useHydrated } from "@/lib/store/hydrated";
import { pluralize } from "@/lib/utils";

/** Floating bar shown while products are queued for comparison. */
export function CompareBar() {
  const hydrated = useHydrated();
  const items = useCompare((s) => s.items);
  const clear = useCompare((s) => s.clear);

  if (!hydrated || items.length === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+4.75rem)] z-40 px-4 md:bottom-4">
      <div className="mx-auto flex max-w-lg items-center gap-3 rounded-2xl border border-line bg-inverse px-3 py-2.5 text-ink-inverse shadow-lift">
        <div className="flex -space-x-2" aria-hidden>
          {items.map((item) => (
            <Image
              key={item.productId}
              src={item.image}
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 rounded-full object-cover ring-2 ring-inverse"
            />
          ))}
        </div>
        <p className="min-w-0 flex-1 text-sm font-semibold">
          <span className="tnum">
            {items.length}/3
          </span>{" "}
          {pluralize(items.length, "gadget")} compared
        </p>
        <Link
          href="/compare"
          className="rounded-lg bg-accent px-3 py-2 text-xs font-bold text-accent-contrast transition hover:bg-accent-strong"
        >
          Compare
        </Link>
        <button
          type="button"
          aria-label="Clear comparison"
          onClick={clear}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-inverse/70 transition hover:text-ink-inverse"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
