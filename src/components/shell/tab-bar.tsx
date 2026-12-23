"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Zap, ShoppingBag, User, type LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useCart, cartCount } from "@/lib/store/cart";
import { ClientOnly } from "@/lib/store/hydrated";

const tabs: {
  href: string;
  label: string;
  icon: LucideIcon;
  cart?: boolean;
}[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/shop", label: "Shop", icon: LayoutGrid },
  { href: "/deals", label: "Deals", icon: Zap },
  { href: "/cart", label: "Cart", icon: ShoppingBag, cart: true },
  { href: "/account", label: "Profile", icon: User },
];

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-raised/92 backdrop-blur-xl md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <ul className="mx-auto flex max-w-lg items-stretch">
        {tabs.map((tab) => {
          const active =
            tab.href === "/"
              ? pathname === "/"
              : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 py-2.5 text-[0.65rem] font-semibold transition-colors",
                  active ? "text-accent" : "text-ink-3 hover:text-ink-2"
                )}
              >
                <span className="relative">
                  <Icon className="h-[1.35rem] w-[1.35rem]" strokeWidth={active ? 2.4 : 1.9} aria-hidden />
                  {tab.cart && (
                    <ClientOnly>
                      <CartBadge />
                    </ClientOnly>
                  )}
                </span>
                {tab.label}
                {active && (
                  <motion.span
                    layoutId="tab-indicator"
                    transition={{ type: "spring", stiffness: 520, damping: 40 }}
                    className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-accent"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function CartBadge() {
  const items = useCart((s) => s.items);
  const count = cartCount(items);
  if (count === 0) return null;
  return (
    <span className="tnum absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-deal px-1 text-[0.6rem] font-bold leading-none text-ink ring-2 ring-raised">
      {count > 99 ? "99+" : count}
    </span>
  );
}
