"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type {
  FinderAnswers,
  FinderBudget,
  FinderCondition,
  FinderResult,
  FinderUse,
} from "@/lib/catalogue";

const BUDGETS: { value: FinderBudget; label: string; hint: string }[] = [
  { value: "under-200k", label: "Under ₦200,000", hint: "Great value daily drivers" },
  { value: "200-400k", label: "₦200,000 – ₦400,000", hint: "Mid-range sweet spot" },
  { value: "400-700k", label: "₦400,000 – ₦700,000", hint: "Near-flagship features" },
  { value: "700k-plus", label: "₦700,000 and above", hint: "Flagships and Pro models" },
  { value: "any", label: "Any budget", hint: "Show me the best matches" },
];

const USES: { value: FinderUse; label: string; hint: string }[] = [
  { value: "photos", label: "Photos & video", hint: "Cameras that hold up day and night" },
  { value: "gaming", label: "Gaming", hint: "Fast chips, smooth screens" },
  { value: "social", label: "Social media", hint: "TikTok, Instagram, WhatsApp all day" },
  { value: "school", label: "School & study", hint: "Notes, research and classes" },
  { value: "work", label: "Work & productivity", hint: "Calls, email and multitasking" },
  { value: "battery", label: "Battery life", hint: "Big batteries that last" },
];

const BRANDS = [
  "any",
  "Apple",
  "Samsung",
  "Google",
  "Xiaomi",
  "Tecno",
  "Infinix",
  "Itel",
  "Oppo",
  "Realme",
  "Huawei",
  "Nokia",
  "JBL",
  "Oraimo",
  "Sony",
  "Anker",
  "Garmin",
];

const CONDITIONS: { value: FinderCondition; label: string }[] = [
  { value: "any", label: "Any condition" },
  { value: "new", label: "Brand new" },
  { value: "uk_used", label: "UK used" },
  { value: "refurbished", label: "Refurbished" },
  { value: "open_box", label: "Open box" },
];

export function FinderQuiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<FinderAnswers>({
    budget: "200-400k",
    use: "photos",
    brand: "any",
    condition: "any",
  });
  const [results, setResults] = useState<FinderResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalSteps = 4;
  const brandOptions = [
    ...(answers.brand !== "any" && !BRANDS.includes(answers.brand)
      ? [answers.brand]
      : []),
    ...BRANDS,
  ];

  async function fetchResults(final: FinderAnswers) {
    setLoading(true);
    setError(null);
    setStep(totalSteps);
    try {
      const res = await fetch("/api/finder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(final),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        results?: FinderResult[];
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        setError(data?.error ?? "Could not load recommendations. Please try again.");
        setResults([]);
      } else {
        setResults(data.results ?? []);
      }
    } catch {
      setError("Network problem. Please try again.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function pick(patch: Partial<FinderAnswers>) {
    setAnswers((prev) => ({ ...prev, ...patch }));
  }

  function restart() {
    setResults(null);
    setError(null);
    setStep(0);
  }

  if (step === totalSteps) {
    return (
      <div className="mt-6">
        {loading ? (
          <div aria-hidden>
            <Skeleton className="h-6 w-56" />
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Skeleton className="h-80 rounded-2xl" />
              <Skeleton className="h-80 rounded-2xl" />
              <Skeleton className="h-80 rounded-2xl" />
            </div>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-line bg-raised p-6 text-center">
            <p className="font-semibold text-ink">{error}</p>
            <Button className="mt-4" onClick={() => void fetchResults(answers)}>
              Try again
            </Button>
          </div>
        ) : (
          <Results results={results ?? []} onRestart={restart} answers={answers} />
        )}
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-2xl border border-line bg-raised p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">
          Question {step + 1} of {totalSteps}
        </p>
        <div className="flex gap-1" aria-hidden>
          {Array.from({ length: totalSteps }).map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-1.5 w-6 rounded-full",
                i <= step ? "bg-accent" : "bg-chip"
              )}
            />
          ))}
        </div>
      </div>

      {step === 0 && (
        <ChoiceStep
          title="What's your budget?"
          hint="We'll only show gadgets that fit — no teasing with what you can't buy."
          options={BUDGETS}
          value={answers.budget}
          onChange={(v) => {
            pick({ budget: v as FinderBudget });
            setStep(1);
          }}
        />
      )}

      {step === 1 && (
        <ChoiceStep
          title="What will you mostly use it for?"
          hint="Pick the one that matters most day to day."
          options={USES}
          value={answers.use}
          onChange={(v) => {
            pick({ use: v as FinderUse });
            setStep(2);
          }}
        />
      )}

      {step === 2 && (
        <ChoiceStep
          title="Do you have a preferred brand?"
          hint="Choose 'No preference' and we'll pick the best value overall."
          options={brandOptions.map((b) => ({
            value: b,
            label: b === "any" ? "No preference" : b,
          }))}
          value={answers.brand}
          onChange={(v) => {
            pick({ brand: v });
            setStep(3);
          }}
          columns
        />
      )}

      {step === 3 && (
        <ChoiceStep
          title="What condition do you want?"
          hint="UK used and refurbished can save you 20–35%, with battery health shown up front."
          options={CONDITIONS}
          value={answers.condition}
          onChange={(v) => {
            const final = { ...answers, condition: v as FinderCondition };
            pick({ condition: v as FinderCondition });
            void fetchResults(final);
          }}
        />
      )}

      {step > 0 && (
        <div className="mt-5">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back
          </Button>
        </div>
      )}
    </div>
  );
}

function ChoiceStep({
  title,
  hint,
  options,
  value,
  onChange,
  columns,
}: {
  title: string;
  hint?: string;
  options: { value: string; label: string; hint?: string }[];
  value: string;
  onChange: (value: string) => void;
  columns?: boolean;
}) {
  return (
    <div className="mt-4">
      <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">
        {title}
      </h2>
      {hint && <p className="mt-1 text-sm text-ink-2">{hint}</p>}
      <div
        role="group"
        aria-label={title}
        className={cn(
          "mt-4 grid gap-2",
          columns ? "grid-cols-2 sm:grid-cols-3" : "sm:grid-cols-2"
        )}
      >
        {options.map((option) => {
          const active = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={cn(
                "flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left transition active:scale-[0.99]",
                active
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-line bg-surface text-ink hover:border-line-strong hover:bg-sunken"
              )}
            >
              <span>
                <span className="block text-sm font-bold">{option.label}</span>
                {option.hint && (
                  <span className="mt-0.5 block text-xs text-ink-2">{option.hint}</span>
                )}
              </span>
              {active && <Check className="h-4 w-4 shrink-0" aria-hidden />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Results({
  results,
  onRestart,
  answers,
}: {
  results: FinderResult[];
  onRestart: () => void;
  answers: FinderAnswers;
}) {
  if (results.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-raised p-6 text-center">
        <p className="font-display text-lg font-bold text-ink">
          No exact match for those answers
        </p>
        <p className="mt-1 text-sm text-ink-2">
          Try a wider budget or any condition, or browse the full shop.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Button onClick={onRestart}>
            <RefreshCw className="h-4 w-4" aria-hidden />
            Start again
          </Button>
          <Link
            href="/shop"
            className="inline-flex h-11 items-center rounded-xl border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-sunken"
          >
            Browse shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
            <Sparkles className="h-4 w-4" aria-hidden />
            Your top picks
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">
            Three gadgets that fit you
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            Based on your answers, here is what we would hand you in store.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={onRestart}>
          <RefreshCw className="h-4 w-4" aria-hidden />
          Start again
        </Button>
      </div>

      <ol className="mt-5 grid gap-4 sm:grid-cols-3">
        {results.map((result, index) => (
          <li key={result.product.id} className="flex flex-col gap-3">
            <div className="relative">
              <span className="absolute -left-2 -top-2 z-10 grid h-7 w-7 place-items-center rounded-full bg-inverse text-xs font-extrabold text-ink-inverse shadow-card">
                {index + 1}
              </span>
              <ProductCard product={result.product} imageSizes="(max-width: 640px) 90vw, 360px" />
            </div>
            <p className="rounded-xl border border-accent/25 bg-accent-soft px-3.5 py-2.5 text-sm font-medium leading-relaxed text-ink">
              {result.reason}
            </p>
          </li>
        ))}
      </ol>

      <p className="mt-5 text-xs text-ink-3">
        Prefer to talk it through? Order on WhatsApp or visit our Lagos store —
        details on the{" "}
        <Link href="/contact" className="font-semibold text-accent hover:underline">
          contact page
        </Link>
        . Your answers: {answers.budget.replace("-", " – ")}, {answers.use},{" "}
        {answers.brand === "any" ? "any brand" : answers.brand},{" "}
        {answers.condition === "any" ? "any condition" : answers.condition.replace("_", " ")}.
      </p>
    </div>
  );
}
