"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Accessible progress stepper used by checkout. */
export function CheckoutStepper({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) {
  return (
    <ol aria-label="Checkout progress" className="flex items-center gap-1.5">
      {steps.map((label, index) => {
        const state =
          index < current ? "done" : index === current ? "current" : "todo";
        return (
          <li
            key={label}
            aria-current={state === "current" ? "step" : undefined}
            className="flex min-w-0 flex-1 items-center gap-1.5"
          >
            <span
              className={cn(
                "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[0.68rem] font-bold",
                state === "done" && "bg-success text-white",
                state === "current" && "bg-accent text-accent-contrast",
                state === "todo" && "bg-chip text-ink-3"
              )}
            >
              {state === "done" ? (
                <Check className="h-3.5 w-3.5" aria-hidden />
              ) : (
                index + 1
              )}
            </span>
            <span
              className={cn(
                "truncate text-xs font-semibold",
                state === "current" ? "text-ink" : "text-ink-3"
              )}
            >
              {label}
              <span className="sr-only">
                {state === "done" ? " (done)" : state === "current" ? " (current step)" : ""}
              </span>
            </span>
            {index < steps.length - 1 && (
              <span aria-hidden className="ml-1 h-px min-w-2 flex-1 bg-line" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
