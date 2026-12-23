import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { AdminNav } from "@/components/admin/admin-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/auth-helpers";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Olyss Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12">
      <Suspense fallback={<Skeleton className="mt-4 h-32 w-full rounded-2xl" />}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </div>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  await io();
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    redirect("/login?callbackUrl=/admin");
  }

  return (
    <>
      <header className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            Olyss admin
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">
            Store dashboard
          </h1>
        </div>
        <p className="text-xs text-ink-3">Signed in as {user.email}</p>
      </header>
      <div className="mt-4">
        <AdminNav />
      </div>
      <div className="mt-6">{children}</div>
    </>
  );
}
