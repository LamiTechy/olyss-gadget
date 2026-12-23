"use client";

import { create } from "zustand";

export type Toast = {
  id: string;
  message: string;
  tone?: "default" | "success" | "error" | "deal";
  action?: { label: string; onClick: () => void };
};

type UIState = {
  cartOpen: boolean;
  filterOpen: boolean;
  searchOpen: boolean;
  toasts: Toast[];
  theme: "light" | "dark" | "system";
  setCartOpen: (open: boolean) => void;
  setFilterOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setTheme: (theme: "light" | "dark" | "system") => void;
  toast: (t: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
};

export const useUI = create<UIState>((set, get) => ({
  cartOpen: false,
  filterOpen: false,
  searchOpen: false,
  toasts: [],
  theme: "system",
  setCartOpen: (cartOpen) => set({ cartOpen }),
  setFilterOpen: (filterOpen) => set({ filterOpen }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setTheme: (theme) => set({ theme }),
  toast: (t) => {
    const id = Math.random().toString(36).slice(2);
    set({ toasts: [...get().toasts, { ...t, id }] });
    setTimeout(() => get().dismiss(id), t.tone === "error" ? 5200 : 3400);
  },
  dismiss: (id) =>
    set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));
