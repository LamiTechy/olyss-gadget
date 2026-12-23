import Link from "next/link";
import { io } from "next/cache";
import { Zap } from "lucide-react";
import { CategoryIcon } from "@/components/icons";
import { ProductRow } from "@/components/home/product-row";
import { FlashCountdown } from "@/components/home/flash-countdown";
import {
  getBestsellers,
  getByTag,
  getFeatured,
  getFlashSale,
  getJustDropped,
  getNewArrivals,
  getPhonesUnder,
  listCategories,
} from "@/lib/catalogue";
import { pluralize } from "@/lib/utils";

export async function CategorySection() {
  await io();
  const cats = await listCategories();

  return (
    <section aria-label="Shop by category" className="mt-8">
      <div className="mb-3 flex items-end justify-between">
        <h2 className="font-display text-xl font-bold text-ink">
          Shop by category
        </h2>
        <Link
          href="/shop"
          className="text-sm font-semibold text-accent transition hover:underline"
        >
          View all
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cats.map((cat) => (
          <li key={cat.slug}>
            <Link
              href={`/shop?category=${cat.slug}`}
              className="group flex h-full flex-col gap-2 rounded-2xl border border-line bg-raised p-4 shadow-card transition hover:border-accent hover:shadow-lift"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent-soft text-accent transition group-hover:bg-accent group-hover:text-accent-contrast">
                <CategoryIcon name={cat.icon} className="h-5 w-5" />
              </span>
              <span className="mt-1 font-display text-base font-bold text-ink">
                {cat.name}
              </span>
              {cat.tagline && (
                <span className="text-xs leading-snug text-ink-2">
                  {cat.tagline}
                </span>
              )}
              <span className="tnum mt-auto text-[0.7rem] font-semibold uppercase tracking-wide text-ink-3">
                {cat.count} {pluralize(cat.count, "gadget")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function FlashSection() {
  await io();
  const flash = await getFlashSale();
  if (!flash || flash.products.length === 0) return null;

  return (
    <section
      aria-label={flash.title}
      className="mt-8 rounded-2xl border border-deal/35 bg-deal/5 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-deal text-ink">
            <Zap className="h-5 w-5 fill-current" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold leading-tight text-ink">
              {flash.title}
            </h2>
            {flash.subtitle && (
              <p className="text-xs leading-snug text-ink-2">{flash.subtitle}</p>
            )}
          </div>
        </div>
        <FlashCountdown endsAt={flash.endsAt} />
      </div>
      <ProductRow items={flash.products} className="mt-4" />
    </section>
  );
}

export async function FeaturedRow() {
  await io();
  const items = await getFeatured();
  return (
    <ProductRow
      title="Featured picks"
      href="/shop?sort=bestselling"
      items={items}
    />
  );
}

export async function JustDroppedRow() {
  await io();
  const items = await getJustDropped();
  return (
    <ProductRow
      title="Just dropped"
      href="/shop?sort=newest"
      items={items}
      linkLabel="See all new"
    />
  );
}

export async function BestsellersRow() {
  await io();
  const items = await getBestsellers();
  return (
    <ProductRow
      title="Bestsellers this week"
      href="/shop?sort=bestselling"
      items={items}
    />
  );
}

export async function NewArrivalsRow() {
  await io();
  const items = await getNewArrivals();
  return (
    <ProductRow
      title="New arrivals"
      href="/shop?sort=newest"
      items={items}
    />
  );
}

export async function IPhonesRow() {
  await io();
  const items = await getByTag("iphones");
  return (
    <ProductRow
      title="iPhones"
      href="/shop?brand=Apple&category=phones"
      items={items}
    />
  );
}

export async function SamsungRow() {
  await io();
  const items = await getByTag("samsung");
  return (
    <ProductRow
      title="Samsung"
      href="/shop?brand=Samsung"
      items={items}
    />
  );
}

export async function BudgetPhonesRow() {
  await io();
  const items = await getByTag("budget");
  return (
    <ProductRow
      title="Budget phones"
      href="/shop?category=phones&max=300000"
      items={items}
    />
  );
}

export async function UkUsedRow() {
  await io();
  const items = await getByTag("uk-used");
  return (
    <ProductRow
      title="UK used phones"
      href="/shop?condition=uk_used"
      items={items}
    />
  );
}

export async function SmartwatchesRow() {
  await io();
  const items = await getByTag("smartwatches");
  return (
    <ProductRow
      title="Smartwatches"
      href="/shop?category=smartwatches"
      items={items}
    />
  );
}

export async function AudioRow() {
  await io();
  const items = await getByTag("audio");
  return (
    <ProductRow
      title="Earbuds and audio"
      href="/shop?category=audio"
      items={items}
    />
  );
}

export async function Under300kRow() {
  await io();
  const items = await getPhonesUnder(300_000);
  return (
    <ProductRow
      title="Phones under ₦300,000"
      href="/shop?category=phones&max=300000"
      items={items}
    />
  );
}
