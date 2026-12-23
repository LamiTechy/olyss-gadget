"use client";

import { useEffect } from "react";
import { useUI } from "@/lib/store/ui";

/**
 * Registers the service worker and surfaces update / offline state.
 * Keeps the shell installable and offline-capable on first visit.
 */
export function ServiceWorker() {
  const toast = useUI((s) => s.toast);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;

    let registration: ServiceWorkerRegistration | null = null;
    let refreshing = false;

    const register = async () => {
      try {
        registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });

        registration.addEventListener("updatefound", () => {
          const installing = registration?.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (
              installing.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              toast({
                message: "A new version of Olyss is ready.",
                tone: "default",
                action: {
                  label: "Refresh",
                  onClick: () => installing.postMessage("SKIP_WAITING"),
                },
              });
            }
          });
        });

        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (refreshing) return;
          refreshing = true;
          window.location.reload();
        });
      } catch {
        /* registration is best-effort */
      }
    };

    const onOnline = () =>
      toast({ message: "You're back online.", tone: "success" });
    const onOffline = () =>
      toast({
        message: "You're offline — saved items are still available.",
        tone: "error",
      });

    register();
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        () => {}
      );
    };
  }, [toast]);

  return null;
}
