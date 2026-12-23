"use client";

import { useEffect, useState } from "react";

function formatLeft(ms: number) {
  if (ms <= 0) return "Ended";
  const total = Math.floor(ms / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const clock = [hours, minutes, seconds]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
  return days > 0 ? `${days}d ${clock}` : clock;
}

export function FlashCountdown({ endsAt }: { endsAt: string }) {
  const [left, setLeft] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setLeft(formatLeft(new Date(endsAt).getTime() - Date.now()));
    const first = setTimeout(tick, 50);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [endsAt]);

  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-deal/30 bg-sunken px-3 py-2">
      <span className="text-[0.65rem] font-bold uppercase tracking-wider text-ink-3">
        Ends in
      </span>
      <span
        className="tnum font-display text-sm font-extrabold text-deal-text"
        aria-live="off"
      >
        {left ?? "––:––:––"}
      </span>
    </div>
  );
}
