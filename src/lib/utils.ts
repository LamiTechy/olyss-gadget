import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Naira formatting with tabular figures-friendly output. */
export function naira(amount: number, opts?: { compact?: boolean }) {
  const value = Math.round(amount);
  if (opts?.compact && value >= 1_000_000) {
    const m = value / 1_000_000;
    return `₦${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  return `₦${value.toLocaleString("en-NG")}`;
}

/** Price range label used across chips and filters. */
export function nairaRange(min: number, max: number) {
  return `${naira(min)} – ${naira(max)}`;
}

export function percentOff(price: number, salePrice: number) {
  if (!price || price <= salePrice) return 0;
  return Math.round(((price - salePrice) / price) * 100);
}

export function pluralize(count: number, singular: string, plural?: string) {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Build a prefilled WhatsApp message. */
export function whatsappLink(phone: string, message: string) {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Human label for the product condition enum. */
export function conditionLabel(c: string) {
  if (c === "new") return "Brand new";
  if (c === "uk_used") return "UK used";
  if (c === "open_box") return "Open box";
  return "Refurbished";
}

export function timeAgo(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}
