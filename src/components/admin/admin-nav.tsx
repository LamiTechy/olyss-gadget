"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/promos", label: "Promos" },
  { href: "/admin/flash-sales", label: "Flash sales" },
  { href: "/admin/bundles", label: "Bundles" },
  { href: "/admin/delivery", label: "Delivery" },
  { href: "/admin/requests", label: "Requests" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/reviews", label: "Reviews & Q&A" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin sections" className="rail -mx-4 overflow-x-auto px-4 pb-1">
      <ul className="flex w-max gap-1.5">
        {links.map((link) => {
          const active = link.exact
            ? pathname === link.href
            : pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition",
                  active
                    ? "bg-inverse text-ink-inverse"
                    : "border border-line bg-raised text-ink-2 hover:border-line-strong hover:text-ink"
                )}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            href="/"
            className="inline-flex h-9 items-center whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-accent hover:underline"
          >
            View store ↗
          </Link>
        </li>
      </ul>
    </nav>
  );
}
