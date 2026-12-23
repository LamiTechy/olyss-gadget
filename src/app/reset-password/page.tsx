import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetForm } from "@/components/auth/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};

type Search = Record<string, string | string[] | undefined>;

export default function ResetPasswordPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <div className="px-4 pb-12">
      <Suspense
        fallback={
          <div className="mx-auto mt-6 max-w-md">
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        }
      >
        <ResetView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ResetView({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const pick = (key: string) => {
    const v = sp[key];
    return (Array.isArray(v) ? v[0] : v) ?? "";
  };

  return <ResetForm email={pick("email")} token={pick("token")} />;
}
