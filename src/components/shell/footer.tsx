import Link from "next/link";
import { useSyncExternalStore } from "react";
import { MessageCircle, Music2, Camera, ShieldCheck, Truck } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { NewsletterForm } from "@/components/shell/newsletter-form";
import { naming, site } from "@/lib/site";
import { whatsappLink } from "@/lib/utils";

const columns = [
  {
    title: "Shop",
    links: [
      { href: "/shop?category=phones", label: "Phones" },
      { href: "/shop?category=tablets", label: "Tablets & iPads" },
      { href: "/shop?category=smartwatches", label: "Smartwatches" },
      { href: "/shop?category=audio", label: "Earbuds & headphones" },
      { href: "/deals", label: "Deals & flash sales" },
      { href: "/finder", label: naming.finder },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/track", label: "Track Order" },
      { href: "/delivery", label: "Delivery" },
      { href: "/warranty", label: "Warranty & returns" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact us" },
      { href: "/swap", label: naming.swap },
    ],
  },
  {
    title: "Olyss",
    links: [
      { href: "/about", label: "About us" },
      { href: "/genuine", label: "Genuine product promise" },
      { href: "/reviews", label: "Customer reviews" },
      { href: "/blog", label: "Tech Guide" },
      { href: "/wishlist", label: naming.wishlistLong },
      { href: "/account", label: "My account" },
    ],
  },
] as const;

// The clock is read on the client only: the server snapshot is a constant, so
// the prerendered HTML stays deterministic while the real year appears after
// hydration.
const subscribe = () => () => {};
const readYear = () => new Date().getFullYear();
const serverYear = () => 2026;

export function Footer() {
  const year = useSyncExternalStore(subscribe, readYear, serverYear);
  return (
    <footer className="mt-10 border-t border-line bg-raised pb-28 md:pb-8 print:hidden">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.2fr_2fr]">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-2">
            {site.tagline} Genuine phones, tablets, smartwatches and audio — inspected
            in Lagos and delivered across Nigeria.
          </p>
          <div className="mt-4 max-w-sm">
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-ink-2">
              Deals & new drops by email
            </p>
            <NewsletterForm />
          </div>
          <div className="mt-4 flex items-center gap-2">
            <a
              href={site.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Olyss Gadget on Instagram"
              className="grid h-10 w-10 place-items-center rounded-xl border border-line text-ink-2 transition hover:border-accent hover:text-accent"
            >
              <Camera className="h-4 w-4" aria-hidden />
            </a>
            <a
              href={site.social.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Olyss Gadget on TikTok"
              className="grid h-10 w-10 place-items-center rounded-xl border border-line text-ink-2 transition hover:border-accent hover:text-accent"
            >
              <Music2 className="h-4 w-4" aria-hidden />
            </a>
            <a
              href={whatsappLink(site.contact.whatsapp, `Hi ${site.shortName}!`)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with Olyss Gadget on WhatsApp"
              className="grid h-10 w-10 place-items-center rounded-xl border border-line text-ink-2 transition hover:border-accent hover:text-accent"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="text-xs font-bold uppercase tracking-wider text-ink-2">
                {column.title}
              </h2>
              <ul className="mt-2.5 space-y-1.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-ink-2 transition hover:text-accent"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {site.name}. {site.contact.address}.
          </p>
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden />
              Genuine product guarantee
            </li>
            <li className="flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-accent" aria-hidden />
              Paystack · Pay on delivery in Lagos
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
