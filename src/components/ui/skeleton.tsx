import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse-soft rounded-lg bg-sunken", className)}
    />
  );
}

/** Fallback for a product rail (title bar + horizontal cards). */
export function RowSkeleton({ withHeader = true }: { withHeader?: boolean }) {
  return (
    <section aria-hidden className="mt-8">
      {withHeader && (
        <div className="mb-3 flex items-center justify-between">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-16" />
        </div>
      )}
      <div className="flex gap-3 overflow-hidden">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="w-[min(60vw,240px)] shrink-0 overflow-hidden rounded-2xl border border-line bg-raised sm:w-[240px]"
          >
            <Skeleton className="aspect-square rounded-none" />
            <div className="space-y-2 p-3">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="mt-2 h-5 w-24" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Fallback for the category tile rail. */
export function CategorySkeleton() {
  return (
    <section aria-hidden className="mt-8">
      <Skeleton className="mb-3 h-6 w-48" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-line bg-raised p-4"
          >
            <Skeleton className="h-11 w-11 rounded-xl" />
            <Skeleton className="mt-3 h-4 w-24" />
            <Skeleton className="mt-2 h-3 w-32" />
          </div>
        ))}
      </div>
    </section>
  );
}
