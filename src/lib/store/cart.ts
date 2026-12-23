"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type CartItem = {
  key: string;
  productId: string;
  slug: string;
  name: string;
  brand: string;
  image: string;
  condition: string;
  variantLabel: string;
  variantKey: string;
  price: number;
  compareAtPrice: number | null;
  qty: number;
  maxStock: number;
};

type CartState = {
  items: CartItem[];
  promoCode: string | null;
  promoDiscount: number;
  addItem: (item: Omit<CartItem, "key" | "qty"> & { qty?: number }) => void;
  setQty: (key: string, qty: number) => void;
  removeItem: (key: string) => void;
  editVariant: (key: string, patch: Partial<CartItem>) => void;
  /** Swap a line to another variant (storage / RAM / colour) from the cart. */
  changeVariant: (
    key: string,
    patch: {
      variantKey: string;
      variantLabel: string;
      price: number;
      compareAtPrice: number | null;
      maxStock: number;
    }
  ) => void;
  applyPromo: (code: string | null, discount: number) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      promoCode: null,
      promoDiscount: 0,
      addItem: (item) =>
        set((state) => {
          const key = `${item.productId}:${item.variantKey}`;
          const existing = state.items.find((i) => i.key === key);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.key === key
                  ? { ...i, qty: Math.min(i.maxStock, i.qty + (item.qty ?? 1)) }
                  : i
              ),
            };
          }
          return {
            items: [
              ...state.items,
              { ...item, key, qty: item.qty ?? 1 },
            ],
          };
        }),
      setQty: (key, qty) =>
        set((state) => ({
          items:
            qty <= 0
              ? state.items.filter((i) => i.key !== key)
              : state.items.map((i) =>
                  i.key === key ? { ...i, qty: Math.min(i.maxStock, qty) } : i
                ),
        })),
      removeItem: (key) =>
        set((state) => ({ items: state.items.filter((i) => i.key !== key) })),
      editVariant: (key, patch) =>
        set((state) => ({
          items: state.items.map((i) => (i.key === key ? { ...i, ...patch } : i)),
        })),
      changeVariant: (key, patch) =>
        set((state) => {
          const current = state.items.find((i) => i.key === key);
          if (!current) return state;
          const newKey = `${current.productId}:${patch.variantKey}`;
          if (newKey === key) return state;
          const target = state.items.find((i) => i.key === newKey);
          if (target) {
            return {
              items: state.items
                .filter((i) => i.key !== key)
                .map((i) =>
                  i.key === newKey
                    ? {
                        ...i,
                        qty: Math.min(i.maxStock, i.qty + current.qty),
                      }
                    : i
                ),
            };
          }
          return {
            items: state.items.map((i) =>
              i.key === key
                ? {
                    ...i,
                    key: newKey,
                    variantKey: patch.variantKey,
                    variantLabel: patch.variantLabel,
                    price: patch.price,
                    compareAtPrice: patch.compareAtPrice,
                    maxStock: patch.maxStock,
                    qty: Math.min(patch.maxStock, Math.max(1, i.qty)),
                  }
                : i
            ),
          };
        }),
      applyPromo: (promoCode, promoDiscount) =>
        set({ promoCode, promoDiscount }),
      clear: () => set({ items: [], promoCode: null, promoDiscount: 0 }),
    }),
    {
      name: "olyss-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        items: s.items,
        promoCode: s.promoCode,
        promoDiscount: s.promoDiscount,
      }),
    }
  )
);

export const cartCount = (items: CartItem[]) =>
  items.reduce((sum, i) => sum + i.qty, 0);

export const cartSubtotal = (items: CartItem[]) =>
  items.reduce((sum, i) => sum + i.price * i.qty, 0);

export const cartSavings = (items: CartItem[]) =>
  items.reduce(
    (sum, i) =>
      sum + (i.compareAtPrice && i.compareAtPrice > i.price
        ? (i.compareAtPrice - i.price) * i.qty
        : 0),
    0
  );
