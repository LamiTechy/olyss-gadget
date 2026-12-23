import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { googleEnabled } from "@/auth.config";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Olyss Gadget account to see orders, addresses and warranty records.",
  robots: { index: false, follow: true },
};

type Search = Record<string, string | string[] | undefined>;

export default function LoginPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <div className="px-4 pb-12">
      <Suspense
        fallback={
          <div className="mx-auto mt-6 max-w-md">
            <Skeleton className="h-80 w-full rounded-2xl" />
          </div>
        }
      >
        <LoginView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginView({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const raw = sp.callbackUrl;
  const callbackRaw = Array.isArray(raw) ? raw[0] : raw;
  // Only allow same-site relative paths.
  const callbackUrl =
    callbackRaw && callbackRaw.startsWith("/") && !callbackRaw.startsWith("//")
      ? callbackRaw
      : "/account";

  return <LoginForm callbackUrl={callbackUrl} googleEnabled={googleEnabled} />;
}
