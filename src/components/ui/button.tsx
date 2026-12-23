"use client";

import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

type Variant =
  | "primary"
  | "secondary"
  | "ghost"
  | "deal"
  | "outline"
  | "dark";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-contrast hover:bg-accent-strong active:scale-[0.98] shadow-[0_8px_20px_-12px_var(--accent-glow)]",
  secondary:
    "bg-raised text-ink border border-line hover:border-line-strong hover:bg-sunken active:scale-[0.98]",
  outline:
    "border border-line-strong text-ink hover:bg-sunken active:scale-[0.98]",
  ghost: "text-ink-2 hover:text-ink hover:bg-sunken active:scale-[0.98]",
  deal: "bg-deal text-ink hover:brightness-105 active:scale-[0.98]",
  dark: "bg-inverse text-ink-inverse hover:opacity-90 active:scale-[0.98]",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm rounded-lg gap-1.5",
  md: "h-11 px-4 text-sm rounded-xl gap-2",
  lg: "h-13 px-6 text-[0.95rem] rounded-xl gap-2",
  icon: "h-11 w-11 rounded-xl",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  loading,
  ...props
}: ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center font-semibold transition-all duration-150",
        "disabled:pointer-events-none disabled:opacity-55",
        variants[variant],
        sizes[size],
        className
      )}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "deal" | "success" | "warning" | "danger";
  className?: string;
}) {
  const tones = {
    neutral: "bg-chip text-ink-2",
    accent: "bg-accent-soft text-accent",
    deal: "bg-deal text-ink font-bold",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wide",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
