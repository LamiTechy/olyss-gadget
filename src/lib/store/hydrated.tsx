"use client";

import { useSyncExternalStore } from "react";

/**
 * Hydration gate without setState-in-effect.
 * Server renders `false`, the client resolves `true` on hydration, which
 * triggers a single re-render — so persisted stores never mismatch SSR.
 */
const subscribe = () => () => {};
const getClient = () => true;
const getServer = () => false;

export function useHydrated() {
  return useSyncExternalStore(subscribe, getClient, getServer);
}

/** Render children only after hydration (for localStorage-backed UI). */
export function ClientOnly({
  children,
  fallback = null,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const hydrated = useHydrated();
  return <>{hydrated ? children : fallback}</>;
}
