import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { googleEnabled } from "@/auth.config";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create an Olyss Gadget account for order history, saved addresses and warranty records.",
  robots: { index: false, follow: true },
};

type Search = Record<string, string | string[] | undefined>;

export default function RegisterPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <div className="px-4 pb-12">
      <Suspense
        fallback={
          <div className="mx-auto mt-6 max-w-md">
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
        }
      >
        <RegisterView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function RegisterView({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const raw = sp.callbackUrl;
  const callbackRaw = Array.isArray(raw) ? raw[0] : raw;
  const callbackUrl =
    callbackRaw && callbackRaw.startsWith("/") && !callbackRaw.startsWith("//")
      ? callbackRaw
      : "/account";

  return <RegisterForm callbackUrl={callbackUrl} googleEnabled={googleEnabled} />;
}
