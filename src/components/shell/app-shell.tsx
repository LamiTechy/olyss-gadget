"use client";

import { Suspense } from "react";
import { TopBar } from "@/components/shell/top-bar";
import { TabBar } from "@/components/shell/tab-bar";
import { Footer } from "@/components/shell/footer";
import { CartSheet } from "@/components/cart/cart-sheet";
import { PendingPaymentBanner } from "@/components/shell/pending-payment-banner";
import { CompareBar } from "@/components/compare/compare-bar";
import { Toasts } from "@/components/ui/toasts";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { ServiceWorker } from "@/components/pwa/service-worker";
import { SearchOverlay } from "@/components/search/search-overlay";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-contrast"
      >
        Skip to content
      </a>

      {/* usePathname() suspends while prerendering routes with unknown
          params — the Suspense boundary keeps the static shell complete. */}
      <Suspense
        fallback={
          <div
            aria-hidden
            className="h-16 border-b border-line bg-surface/90 pt-[env(safe-area-inset-top,0px)]"
          />
        }
      >
        <TopBar />
      </Suspense>

      {/* usePathname() suspends while prerendering — same reason as above. */}
      <Suspense fallback={null}>
        <PendingPaymentBanner />
      </Suspense>

      <main id="main" className="flex-1">
        {children}
      </main>

      <Footer />
      <Suspense
        fallback={
          <div
            aria-hidden
            className="fixed inset-x-0 bottom-0 z-40 h-16 border-t border-line bg-raised md:hidden"
            style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
          />
        }
      >
        <TabBar />
      </Suspense>

      <CartSheet />
      <CompareBar />
      <SearchOverlay />
      <Toasts />
      <InstallPrompt />
      <ServiceWorker />
    </div>
  );
}
