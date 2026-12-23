import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { blogPosts } from "@/lib/blog";
import { getProductSlugs, listCategories } from "@/lib/catalogue";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = site.origin.replace(/\/+$/, "");
  const now = new Date();

  const staticPaths: { path: string; priority: number; freq: "daily" | "weekly" | "monthly" }[] = [
    { path: "/", priority: 1, freq: "daily" },
    { path: "/shop", priority: 0.9, freq: "daily" },
    { path: "/deals", priority: 0.9, freq: "daily" },
    { path: "/finder", priority: 0.7, freq: "monthly" },
    { path: "/swap", priority: 0.6, freq: "monthly" },
    { path: "/about", priority: 0.5, freq: "monthly" },
    { path: "/genuine", priority: 0.5, freq: "monthly" },
    { path: "/warranty", priority: 0.5, freq: "monthly" },
    { path: "/delivery", priority: 0.5, freq: "monthly" },
    { path: "/faq", priority: 0.5, freq: "monthly" },
    { path: "/reviews", priority: 0.6, freq: "weekly" },
    { path: "/contact", priority: 0.5, freq: "monthly" },
    { path: "/track", priority: 0.4, freq: "monthly" },
    { path: "/blog", priority: 0.7, freq: "weekly" },
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${base}${p.path === "/" ? "" : p.path}`,
    lastModified: now,
    changeFrequency: p.freq,
    priority: p.priority,
  }));

  for (const post of blogPosts) {
    entries.push({
      url: `${base}/blog/${post.slug}`,
      lastModified: new Date(post.date),
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  try {
    const [categories, slugs] = await Promise.all([
      listCategories(),
      getProductSlugs(),
    ]);
    for (const cat of categories) {
      entries.push({
        url: `${base}/shop?category=${cat.slug}`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
    for (const slug of slugs) {
      entries.push({
        url: `${base}/product/${slug}`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
  } catch (error) {
    console.error("[sitemap] catalogue skipped:", (error as Error).message);
  }

  return entries;
}
