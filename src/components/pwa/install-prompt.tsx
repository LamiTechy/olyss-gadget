"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Download, Share, Plus, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { OlyssSymbol } from "@/components/brand/logo";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "olyss-install-dismissed";

const subscribe = () => () => {};

function getStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function getIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !("MSStream" in window);
}

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const standalone = useSyncExternalStore(subscribe, getStandalone, () => true);
  const ios = useSyncExternalStore(subscribe, getIOS, () => false);
  const [visible, setVisible] = useState(false);
  const [installedNow, setInstalledNow] = useState(false);

  useEffect(() => {
    if (standalone) return undefined;
    const dismissed = window.localStorage.getItem(DISMISS_KEY);
    if (dismissed) return undefined;
    // Only show once the browser has actually offered a prompt (Chromium),
    // or after a beat on iOS where there is no event.
    const timer = window.setTimeout(() => {
      if (ios || deferred) setVisible(true);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [deferred, ios, standalone]);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      const dismissed = window.localStorage.getItem(DISMISS_KEY);
      if (!dismissed) setVisible(true);
    };
    const installedHandler = () => {
      setInstalledNow(true);
      setVisible(false);
    };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", installedHandler);
    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, []);

  const dismiss = () => {
    window.localStorage.setItem(DISMISS_KEY, "1");
    setVisible(false);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") setVisible(false);
    setDeferred(null);
  };

  if (standalone || installedNow) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
          className="pointer-events-auto fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom,0px)+5.25rem)] z-40 sm:inset-x-auto sm:right-4 sm:w-[380px]"
        >
          <div className="flex items-start gap-3 rounded-xl border border-line bg-raised p-3.5 shadow-lift">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
              <OlyssSymbol className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold text-ink">
                Add Olyss to your home screen
              </p>
              {deferred ? (
                <p className="mt-0.5 text-xs leading-relaxed text-ink-2">
                  Shop faster, get order alerts and browse your saved gadgets offline.
                </p>
              ) : ios ? (
                <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs leading-relaxed text-ink-2">
                  Tap <Share aria-hidden className="h-3.5 w-3.5 inline" />
                  then <strong className="font-semibold text-ink">Add to Home Screen</strong>
                  <Plus aria-hidden className="h-3.5 w-3.5 inline" />
                </p>
              ) : (
                <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs leading-relaxed text-ink-2">
                  Open the <Menu aria-hidden className="h-3.5 w-3.5 inline" />
                  menu and choose <strong className="font-semibold text-ink">Install app</strong>
                </p>
              )}
              <div className="mt-2.5 flex gap-2">
                {deferred && (
                  <button
                    type="button"
                    onClick={install}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-contrast transition hover:bg-accent-strong"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden />
                    Install
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismiss}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-ink-2 transition hover:bg-sunken"
                >
                  Not now
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss install prompt"
              className={cn(
                "-m-1 rounded-md p-1 text-ink-3 transition hover:bg-sunken hover:text-ink"
              )}
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
