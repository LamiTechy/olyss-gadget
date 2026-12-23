"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock, Search, SearchX, TrendingUp, X } from "lucide-react";
import { useUI } from "@/lib/store/ui";
import { cn, conditionLabel, naira } from "@/lib/utils";

type SearchItem = {
  slug: string;
  name: string;
  brand: string;
  condition: string;
  price: number;
  image: string;
};

const POPULAR = [
  "iPhone",
  "Samsung",
  "smartwatch",
  "AirPods",
  "iPad",
  "refurbished",
];

const RECENT_KEY = "olyss:recent-searches";
const RECENT_MAX = 6;

const spring = { type: "spring" as const, stiffness: 480, damping: 42, mass: 0.9 };

function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function pushRecent(term: string) {
  try {
    const next = [term, ...readRecent().filter((t) => t !== term)].slice(0, RECENT_MAX);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable — recent searches are a nicety */
  }
}

export function SearchOverlay() {
  const open = useUI((s) => s.searchOpen);
  const setOpen = useUI((s) => s.setSearchOpen);
  const router = useRouter();

  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<SearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      setRecent(readRecent());
      setItems([]);
      setLoading(false);
      inputRef.current?.focus();
    }, 80);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) return undefined;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      (async () => {
        try {
          const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
            signal: controller.signal,
          });
          if (!res.ok) throw new Error(`search ${res.status}`);
          const data = (await res.json()) as { items: SearchItem[] };
          setItems(data.items);
        } catch (error) {
          if ((error as Error).name !== "AbortError") setItems([]);
        } finally {
          if (!controller.signal.aborted) setLoading(false);
        }
      })();
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const term = query.trim();

  function commit(t: string) {
    const q = t.trim();
    if (!q) return;
    pushRecent(q);
    setOpen(false);
    setQuery("");
    router.push(`/shop?q=${encodeURIComponent(q)}`);
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            aria-hidden
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search products"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={spring}
            className="absolute inset-x-0 top-0 flex max-h-[90svh] flex-col overflow-hidden bg-raised pb-[env(safe-area-inset-bottom,0px)] shadow-sheet sm:inset-x-5 sm:top-[12svh] sm:max-h-[68svh] sm:rounded-2xl sm:border sm:border-line"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (term) commit(term);
              }}
              className="flex items-center gap-3 border-b border-line px-4"
            >
              <Search className="h-5 w-5 shrink-0 text-ink-3" aria-hidden />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search phones, tablets, watches…"
                aria-label="Search products"
                autoComplete="off"
                spellCheck={false}
                className="h-14 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="rounded-lg p-1.5 text-ink-3 transition hover:bg-sunken hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close search"
                className="rounded-lg p-1.5 text-ink-3 transition hover:bg-sunken hover:text-ink sm:hidden"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </form>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              {term.length < 2 ? (
                <IdleState
                  recent={recent}
                  onPick={(t) => {
                    setQuery(t);
                    pushRecent(t);
                  }}
                  onClear={() => {
                    try {
                      localStorage.removeItem(RECENT_KEY);
                    } catch {
                      /* ignore */
                    }
                    setRecent([]);
                  }}
                />
              ) : loading ? (
                <ul className="space-y-2" aria-busy>
                  {[0, 1, 2].map((i) => (
                    <li key={i} className="flex items-center gap-3 rounded-xl p-2">
                      <div className="skeleton h-12 w-12 shrink-0 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <div className="skeleton h-4 w-2/3 rounded" />
                        <div className="skeleton h-3 w-1/3 rounded" />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                  <SearchX className="h-8 w-8 text-ink-3" aria-hidden />
                  <p className="text-sm font-semibold text-ink">
                    No matches for “{term}”
                  </p>
                  <p className="text-sm text-ink-2">
                    Try a brand, model or category — or ask us on WhatsApp.
                  </p>
                  <button
                    type="button"
                    onClick={() => commit(term)}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-accent-soft px-4 py-2 text-sm font-semibold text-accent transition hover:brightness-95"
                  >
                    See all results <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ) : (
                <ul className="space-y-1">
                  {items.map((item) => (
                    <li key={item.slug}>
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={() => {
                          pushRecent(term);
                          setOpen(false);
                        }}
                        className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-sunken"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image}
                          alt=""
                          width={48}
                          height={48}
                          className="h-12 w-12 shrink-0 rounded-lg bg-sunken object-contain p-1"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">
                            {item.name}
                          </span>
                          <span className="block truncate text-xs text-ink-2">
                            {item.brand} · {conditionLabel(item.condition)}
                          </span>
                        </span>
                        <span className="tnum shrink-0 text-sm font-bold text-ink">
                          {naira(item.price)}
                        </span>
                      </Link>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={() => commit(term)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-2 py-2.5 text-sm font-semibold text-accent transition hover:bg-sunken"
                    >
                      See all results for “{term}”
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </button>
                  </li>
                </ul>
              )}
            </div>

            <div className="hidden items-center justify-between border-t border-line px-4 py-2 text-[0.7rem] text-ink-3 sm:flex">
              <span>
                <kbd className="rounded bg-sunken px-1.5 py-0.5 font-sans font-semibold">Enter</kbd>{" "}
                to search ·{" "}
                <kbd className="rounded bg-sunken px-1.5 py-0.5 font-sans font-semibold">Esc</kbd>{" "}
                to close
              </span>
              <span>Free delivery over ₦300,000</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function IdleState({
  recent,
  onPick,
  onClear,
}: {
  recent: string[];
  onPick: (term: string) => void;
  onClear: () => void;
}) {
  return (
    <div className="space-y-5">
      {recent.length > 0 && (
        <section aria-label="Recent searches">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-3">
              <Clock className="h-3.5 w-3.5" aria-hidden /> Recent
            </h3>
            <button
              type="button"
              onClick={onClear}
              className="text-xs font-semibold text-ink-2 transition hover:text-ink"
            >
              Clear
            </button>
          </div>
          <ul className="flex flex-wrap gap-2">
            {recent.map((term) => (
              <li key={term}>
                <button
                  type="button"
                  onClick={() => onPick(term)}
                  className="rounded-full bg-chip px-3.5 py-1.5 text-sm font-medium text-ink-2 transition hover:bg-sunken hover:text-ink"
                >
                  {term}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Popular searches">
        <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-3">
          <TrendingUp className="h-3.5 w-3.5" aria-hidden /> Popular right now
        </h3>
        <ul className="flex flex-wrap gap-2">
          {POPULAR.map((term) => (
            <li key={term}>
              <button
                type="button"
                onClick={() => onPick(term)}
                className={cn(
                  "rounded-full border border-line px-3.5 py-1.5 text-sm font-medium text-ink transition",
                  "hover:border-accent hover:text-accent"
                )}
              >
                {term}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
