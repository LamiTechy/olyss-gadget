import { Skeleton } from "@/components/ui/skeleton";

export function ShopSkeleton() {
  return (
    <div aria-hidden className="mt-5 grid gap-6 lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <div className="space-y-5 rounded-2xl border border-line bg-raised p-4">
          {[0, 1, 2, 3].map((g) => (
            <div key={g} className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-full" />
              <Skeleton className="h-7 w-4/5" />
              <Skeleton className="h-7 w-3/5" />
            </div>
          ))}
        </div>
      </aside>
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-10 w-44" />
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <li
              key={i}
              className="overflow-hidden rounded-2xl border border-line bg-raised"
            >
              <Skeleton className="aspect-square rounded-none" />
              <div className="space-y-2 p-3">
                <Skeleton className="h-3 w-14" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="mt-1 h-5 w-24" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
