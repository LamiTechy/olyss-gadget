"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type SavedProduct = {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  image: string;
  price: number;
  compareAtPrice: number | null;
  savedAt: number;
  /** Price recorded when saved — used to flag price drops. */
  priceWhenSaved: number;
};

type WishlistState = {
  items: SavedProduct[];
  toggle: (item: Omit<SavedProduct, "savedAt" | "priceWhenSaved">) => boolean;
  remove: (productId: string) => void;
  has: (productId: string) => boolean;
  /** Merge items synced from the signed-in account (no duplicates). */
  importMany: (items: Omit<SavedProduct, "savedAt" | "priceWhenSaved">[]) => void;
  clear: () => void;
};

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (item) => {
        const exists = get().items.some((i) => i.productId === item.productId);
        if (exists) {
          set((s) => ({ items: s.items.filter((i) => i.productId !== item.productId) }));
          return false;
        }
        set((s) => ({
          items: [
            {
              ...item,
              priceWhenSaved: item.price,
              savedAt: Date.now(),
            },
            ...s.items,
          ],
        }));
        return true;
      },
      remove: (productId) =>
        set((s) => ({ items: s.items.filter((i) => i.productId !== productId) })),
      has: (productId) => get().items.some((i) => i.productId === productId),
      importMany: (incoming) =>
        set((s) => {
          const known = new Set(s.items.map((i) => i.productId));
          const fresh = incoming
            .filter((i) => !known.has(i.productId))
            .map((i) => ({
              ...i,
              priceWhenSaved: i.price,
              savedAt: Date.now(),
            }));
          return fresh.length ? { items: [...s.items, ...fresh] } : s;
        }),
      clear: () => set({ items: [] }),
    }),
    { name: "olyss-wishlist", storage: createJSONStorage(() => localStorage) }
  )
);

export type CompareProduct = {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  image: string;
  price: number;
  category: string;
  condition: string;
};

type CompareState = {
  items: CompareProduct[];
  /** Returns false when the 3-product limit is reached. */
  add: (item: CompareProduct) => boolean;
  remove: (productId: string) => void;
  clear: () => void;
};

export const COMPARE_LIMIT = 3;

export const useCompare = create<CompareState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item) => {
        const items = get().items;
        if (items.some((i) => i.productId === item.productId)) return true;
        if (items.length >= COMPARE_LIMIT) return false;
        set({ items: [...items, item] });
        return true;
      },
      remove: (productId) =>
        set((s) => ({ items: s.items.filter((i) => i.productId !== productId) })),
      clear: () => set({ items: [] }),
    }),
    { name: "olyss-compare", storage: createJSONStorage(() => localStorage) }
  )
);

/** Recently viewed — powers the offline "viewed before" list. */
type RecentState = {
  items: CompareProduct[];
  push: (item: CompareProduct) => void;
};

export const useRecent = create<RecentState>()(
  persist(
    (set) => ({
      items: [],
      push: (item) =>
        set((s) => ({
          items: [item, ...s.items.filter((i) => i.productId !== item.productId)].slice(0, 12),
        })),
    }),
    { name: "olyss-recent", storage: createJSONStorage(() => localStorage) }
  )
);
