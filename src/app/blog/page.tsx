import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { PageHeader } from "@/components/content/page-header";
import { blogPosts, formatPostDate } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Tech Guide",
  description:
    "Short, practical buying guides from Olyss Gadget — how to check a used iPhone, the best phones under ₦300,000, the best phones for photos and how to check IMEI and battery health.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-12">
      <PageHeader
        eyebrow="Tech Guide"
        title="Buy smarter with a little know-how"
        intro="Short, practical guides from the Olyss team — written for phone buyers in Nigeria. No jargon dumps, just what helps you choose and check."
      />

      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {blogPosts.map((post) => (
          <li key={post.slug}>
            <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-raised shadow-card transition hover:border-accent hover:shadow-lift">
              <Link href={`/blog/${post.slug}`} className="flex h-full flex-col">
                <div className="relative aspect-[16/9] overflow-hidden bg-sunken">
                  <Image
                    src={post.image}
                    alt={post.imageAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[0.68rem] font-bold uppercase tracking-wider text-accent">
                    {post.category}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-bold leading-snug text-ink">
                    {post.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                    {post.excerpt}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs text-ink-3">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden />
                      {post.readMinutes} min read
                    </span>
                    <span>{formatPostDate(post.date)}</span>
                  </div>
                </div>
              </Link>
            </article>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-inverse px-5 py-5 text-ink-inverse">
        <div>
          <p className="font-display text-lg font-bold">Not sure which one to pick?</p>
          <p className="mt-0.5 text-sm text-ink-inverse/75">
            Answer four quick questions and we&apos;ll shortlist three gadgets for you.
          </p>
        </div>
        <Link
          href="/finder"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong"
        >
          Find My Gadget <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
