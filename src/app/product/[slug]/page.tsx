import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Suspense } from "react";
import { ProductRow } from "@/components/home/product-row";
import { BuyBox } from "@/components/product/buy-box";
import { ProductGallery } from "@/components/product/product-gallery";
import { FrequentlyBought } from "@/components/product/frequently-bought";
import {
  InstalmentRequest,
  PriceDropAlert,
  TrackRecent,
} from "@/components/product/product-forms";
import {
  Breadcrumbs,
  DeliverySection,
  KeySpecs,
  ProductDescription,
  QuestionsSection,
  ReviewsSection,
  SpecsTable,
  TrustBlock,
} from "@/components/product/product-sections";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getFrequentlyBoughtWith,
  getProduct,
  getProductSlugs,
  getQuestions,
  getRelated,
  getReviews,
} from "@/lib/catalogue";
import { site } from "@/lib/site";

const conditionSchema: Record<string, string> = {
  new: "https://schema.org/NewCondition",
  uk_used: "https://schema.org/UsedCondition",
  open_box: "https://schema.org/UsedCondition",
  refurbished: "https://schema.org/RefurbishedCondition",
};

/**
 * Prerender a shell per known product: with every slug known at build time,
 * `usePathname()` in the shell (TopBar/TabBar) resolves during prerendering,
 * and each product gets an instant-navigation static shell.
 */
export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product not found" };

  const description =
    product.summary ??
    product.description?.slice(0, 155) ??
    `${product.name} by ${product.brand} at Olyss Gadget.`;
  const image = product.images[0];

  return {
    title: product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: product.name,
      description,
      url: `/product/${product.slug}`,
      siteName: site.name,
      images: image ? [{ url: image.url, alt: image.alt ?? product.name }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description,
      images: image ? [image.url] : [],
    },
  };
}

export default function ProductPage({
  params,
}: PageProps<"/product/[slug]">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductView params={params} />
      </Suspense>
    </div>
  );
}

async function ProductView({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Keep DB work out of the prerender shell — same pattern as the home sections.
  await io();

  const product = await getProduct(slug);
  if (!product) notFound();

  const [reviews, related, questions, fbt] = await Promise.all([
    getReviews(product.id),
    getRelated(product),
    getQuestions(product.id),
    getFrequentlyBoughtWith(product),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images.map((img) => img.url),
    description: product.summary ?? product.description ?? undefined,
    sku: product.id,
    brand: { "@type": "Brand", name: product.brand },
    condition: conditionSchema[product.condition],
    ...(product.reviewCount > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: product.rating,
        reviewCount: product.reviewCount,
      },
    }),
    offers: {
      "@type": "Offer",
      priceCurrency: site.currency,
      price: product.price,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: `${site.origin}/product/${product.slug}`,
      seller: { "@type": "Organization", name: site.name },
    },
  };

  return (
    <article className="pt-4">
      <Breadcrumbs product={product} />

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <ProductGallery images={product.images} name={product.name} />
        <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <BuyBox product={product} />
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <KeySpecs items={product.keySpecs} />
        <ProductDescription product={product} />
      </div>

      <SpecsTable specs={product.specs} />
      <TrustBlock product={product} />
      <DeliverySection />

      {fbt[0] && (
        <FrequentlyBought
          product={product}
          partner={{
            id: fbt[0].id,
            slug: fbt[0].slug,
            name: fbt[0].name,
            brand: fbt[0].brand,
            image: fbt[0].images[0]?.url ?? "/icon-192.png",
            condition: fbt[0].condition,
            price: fbt[0].price,
            compareAtPrice: fbt[0].compareAtPrice,
            maxStock: fbt[0].stock,
            variantKey: "base",
            variantLabel: "Standard",
          }}
        />
      )}

      <section className="mt-10 grid gap-3 lg:grid-cols-2">
        <PriceDropAlert productId={product.id} price={product.price} />
        {product.price >= 300_000 && (
          <div className="flex flex-col justify-center gap-1.5 rounded-2xl border border-line bg-raised p-4">
            <p className="text-sm font-bold text-ink">Pay in instalments</p>
            <p className="text-xs leading-relaxed text-ink-2">
              High-value gadget? Ask us about a 3, 6 or 12-month plan. Approval is
              manual and you get the device once the plan is agreed.
            </p>
            <InstalmentRequest
              productId={product.id}
              productName={product.name}
              price={product.price}
            />
          </div>
        )}
      </section>

      <ReviewsSection product={product} reviews={reviews} />
      <QuestionsSection productId={product.id} items={questions} />

      <ProductRow
        title="Similar products"
        href={`/shop?category=${product.categorySlug}`}
        items={related}
        className="mt-10"
      />

      <TrackRecent product={product} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </article>
  );
}

function ProductSkeleton() {
  return (
    <div aria-hidden className="pt-4">
      <Skeleton className="h-4 w-56" />
      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-3">
          <Skeleton className="aspect-square rounded-2xl" />
          <div className="flex gap-2">
            <Skeleton className="h-16 w-16 rounded-xl" />
            <Skeleton className="h-16 w-16 rounded-xl" />
            <Skeleton className="h-16 w-16 rounded-xl" />
          </div>
        </div>
        <div className="space-y-3">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-5 w-44" />
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-13 w-full rounded-xl" />
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-11 rounded-xl" />
            <Skeleton className="h-11 rounded-xl" />
            <Skeleton className="h-11 rounded-xl" />
          </div>
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </div>
      <div className="mt-10 space-y-3">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}
