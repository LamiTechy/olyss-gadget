import { cn } from "@/lib/utils";

/**
 * Olyss symbol — a power-button ring with circuit nodes.
 * Works filled in a single colour, so it scales from 16px to maskable PWA icons.
 */
export function OlyssSymbol({
  className,
  title,
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn("shrink-0", className)}
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      fill="none"
    >
      {title ? <title>{title}</title> : null}
      <g
        stroke="currentColor"
        strokeWidth={4.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Ring with a gap at the top */}
        <path d="M31.5 11.01A15 15 0 1 1 16.5 11.01" />
        {/* Power stroke */}
        <path d="M24 5.5V19" />
        {/* Circuit traces */}
        <path d="M4.5 24H9" />
        <path d="M39 24h4.5" />
      </g>
      <g fill="currentColor">
        <circle cx="9" cy="24" r="3.1" />
        <circle cx="39" cy="24" r="3.1" />
      </g>
    </svg>
  );
}

/** Full wordmark: OLYSS (bold) + GADGET (light, spaced) with the symbol. */
export function Wordmark({
  className,
  symbolClassName,
  compact = false,
}: {
  className?: string;
  symbolClassName?: string;
  compact?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 select-none",
        className
      )}
    >
      <OlyssSymbol
        className={cn("h-7 w-7 text-accent", symbolClassName)}
      />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.05rem] font-extrabold tracking-[-0.02em] text-ink">
          OLYSS
        </span>
        {!compact && (
          <span className="font-display text-[0.58rem] font-medium uppercase tracking-[0.34em] text-ink-3">
            Gadget
          </span>
        )}
      </span>
    </span>
  );
}
