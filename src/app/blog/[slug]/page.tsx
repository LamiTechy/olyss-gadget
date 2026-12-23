import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock } from "lucide-react";
import { Prose } from "@/components/content/page-header";
import { blogPosts, formatPostDate, getBlogPost } from "@/lib/blog";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return { title: "Guide not found" };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url: `${site.origin}/blog/${post.slug}`,
      images: [{ url: post.image, alt: post.imageAlt }],
      publishedTime: post.date,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    image: `${site.origin}${post.image}`,
    datePublished: post.date,
    author: { "@type": "Organization", name: site.name },
    publisher: { "@type": "Organization", name: site.name },
    mainEntityOfPage: `${site.origin}/blog/${post.slug}`,
  };

  const others = blogPosts.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <article className="mx-auto w-full max-w-3xl px-4 pb-12">
      <Link
        href="/blog"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Tech Guide
      </Link>

      <header className="mt-4">
        <p className="text-xs font-bold uppercase tracking-widest text-accent">
          {post.category}
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
          {post.title}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-3">
          <time dateTime={post.date}>{formatPostDate(post.date)}</time>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {post.readMinutes} min read
          </span>
        </div>
      </header>

      <div className="relative mt-5 aspect-[16/9] overflow-hidden rounded-2xl bg-sunken">
        <Image
          src={post.image}
          alt={post.imageAlt}
          fill
          sizes="(max-width: 768px) 100vw, 720px"
          priority
          className="object-cover"
        />
      </div>

      <Prose>
        {post.sections.map((section, index) => (
          <section key={index}>
            {section.heading && <h2>{section.heading}</h2>}
            {section.paragraphs?.map((text, pIndex) => (
              <p key={pIndex}>{text}</p>
            ))}
            {section.list && (
              section.ordered ? (
                <ol>
                  {section.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              ) : (
                <ul>
                  {section.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )
            )}
          </section>
        ))}
      </Prose>

      <div className="mt-8 rounded-2xl border border-line bg-raised p-5">
        <p className="font-display text-base font-bold text-ink">Ready to shop?</p>
        <p className="mt-1 text-sm text-ink-2">
          Every gadget in our store is checked, graded and backed by warranty.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href="/shop"
            className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong"
          >
            Browse gadgets
          </Link>
          <Link
            href="/finder"
            className="inline-flex h-10 items-center rounded-xl border border-line-strong px-4 text-sm font-semibold text-ink transition hover:bg-sunken"
          >
            Find My Gadget
          </Link>
        </div>
      </div>

      {others.length > 0 && (
        <aside className="mt-8">
          <h2 className="font-display text-lg font-bold text-ink">More guides</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {others.map((other) => (
              <li key={other.slug}>
                <Link
                  href={`/blog/${other.slug}`}
                  className="block h-full rounded-2xl border border-line bg-raised p-4 transition hover:border-accent"
                >
                  <p className="text-[0.68rem] font-bold uppercase tracking-wider text-accent">
                    {other.category}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold leading-snug text-ink">
                    {other.title}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </article>
  );
}
