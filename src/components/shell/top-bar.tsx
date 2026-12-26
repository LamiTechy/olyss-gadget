"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Heart, ShoppingBag, User, MessageCircle } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { ClientOnly } from "@/lib/store/hydrated";
import { useCart, cartCount } from "@/lib/store/cart";
import { useUI } from "@/lib/store/ui";
import { site, naming } from "@/lib/site";
import { cn, whatsappLink } from "@/lib/utils";

const navLinks = [
  { href: "/shop", label: "Shop" },
  { href: "/deals", label: "Deals" },
  { href: "/finder", label: naming.finder },
  { href: "/swap", label: naming.swap },
  { href: "/track", label: "Track Order" },
] as const;

export function TopBar() {
  const pathname = usePathname();
  const setSearchOpen = useUI((s) => s.setSearchOpen);
  const setCartOpen = useUI((s) => s.setCartOpen);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 pt-[env(safe-area-inset-top,0px)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-4">
        <Link href="/" aria-label="Olyss Gadget home" className="shrink-0">
          <Wordmark />
        </Link>

        <nav aria-label="Sections" className="ml-4 hidden lg:block">
          <ul className="flex items-center gap-1">
            {navLinks.map((link) => {
              const active = pathname.startsWith(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                      active
                        ? "bg-accent-soft text-accent"
                        : "text-ink-2 hover:bg-sunken hover:text-ink"
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search products"
            className="grid h-10 w-10 place-items-center rounded-xl text-ink-2 transition hover:bg-sunken hover:text-ink"
          >
            <Search className="h-5 w-5" aria-hidden />
          </button>

          <ThemeToggle />

          <Link
            href="/wishlist"
            aria-label={naming.wishlistLong}
            className="hidden h-10 w-10 place-items-center rounded-xl text-ink-2 transition hover:bg-sunken hover:text-ink sm:grid"
          >
            <Heart className="h-5 w-5" aria-hidden />
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open ${naming.cart}`}
            className="relative grid h-10 w-10 place-items-center rounded-xl text-ink-2 transition hover:bg-sunken hover:text-ink"
          >
            <ShoppingBag className="h-5 w-5" aria-hidden />
            <ClientOnly>
              <CartCount />
            </ClientOnly>
          </button>

          <Link
            href="/account"
            aria-label="Your account"
            className="hidden h-10 w-10 place-items-center rounded-xl text-ink-2 transition hover:bg-sunken hover:text-ink sm:grid"
          >
            <User className="h-5 w-5" aria-hidden />
          </Link>

          <a
            href={whatsappLink(site.contact.whatsapp, "Hi Olyss, I'd like to ask about a gadget.")}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with Olyss on WhatsApp"
            className="ml-1 hidden h-10 items-center gap-2 rounded-xl bg-success-soft px-3.5 text-sm font-semibold text-success transition hover:brightness-95 sm:inline-flex"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            WhatsApp
          </a>
        </div>
      </div>
    </header>
  );
}

function CartCount() {
  const items = useCart((s) => s.items);
  const count = cartCount(items);
  if (count === 0) return null;
  return (
    <span className="tnum absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-deal px-1 text-[0.6rem] font-bold leading-none text-ink ring-2 ring-surface">
      {count > 99 ? "99+" : count}
    </span>
  );
}
