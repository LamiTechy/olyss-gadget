"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";

/** Re-checks the payment automatically while confirmation is pending. */
export function AutoRefresh({ seconds = 6 }: { seconds?: number }) {
  useEffect(() => {
    const timer = setTimeout(() => window.location.reload(), seconds * 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  return (
    <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-3">
      <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden />
      Checking again automatically in {seconds}s — or{" "}
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="font-semibold text-accent hover:underline"
      >
        refresh now
      </button>
      .
    </p>
  );
}
