"use client";

import { Moon, Sun } from "lucide-react";
import { useReducer, useSyncExternalStore } from "react";
import { readStoredTheme, resolveTheme, storeTheme } from "@/lib/theme";

const subscribe = () => () => {};
const getClient = () => resolveTheme(readStoredTheme());
const getServer = () => null;

/**
 * Light/dark switch in the header. The resolved theme is read through
 * useSyncExternalStore so the server renders a stable placeholder and the
 * client corrects it after hydration — the theme itself is already applied
 * by the inline script in the root layout.
 */
export function ThemeToggle() {
  const resolved = useSyncExternalStore(subscribe, getClient, getServer);
  const [, forceRender] = useReducer((n: number) => n + 1, 0);

  const next = resolved === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      aria-label={resolved ? `Switch to ${next} mode` : "Toggle colour theme"}
      onClick={() => {
        storeTheme(next);
        forceRender();
      }}
      className="grid h-10 w-10 place-items-center rounded-xl text-ink-2 transition hover:bg-sunken hover:text-ink"
    >
      {resolved === null ? (
        <span className="h-5 w-5" aria-hidden />
      ) : resolved === "dark" ? (
        <Sun className="h-5 w-5" aria-hidden />
      ) : (
        <Moon className="h-5 w-5" aria-hidden />
      )}
    </button>
  );
}
