import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${site.name} — ${site.tagline}`,
    short_name: site.shortName,
    description: site.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: site.backgroundLight,
    theme_color: site.themeColor,
    categories: ["shopping", "business"],
    lang: "en-NG",
    dir: "ltr",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      { src: "/favicon.png", sizes: "any", type: "image/png" },
    ],
    shortcuts: [
      {
        name: "Shop all gadgets",
        short_name: "Shop",
        description: "Browse phones, tablets, smartwatches and audio",
        url: "/shop",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Deals & flash sales",
        short_name: "Deals",
        description: "Flash sales, bundles and clearance",
        url: "/deals",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Track my order",
        short_name: "Track Order",
        description: "Check the status of your Olyss order",
        url: "/track",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
