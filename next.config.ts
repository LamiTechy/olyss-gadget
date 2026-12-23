import type { NextConfig } from "next";

function r2ImagePatterns() {
  const patterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
    { protocol: "https", hostname: "**.r2.dev" },
  ];
  const publicUrl = process.env.R2_PUBLIC_URL;
  if (publicUrl) {
    try {
      const url = new URL(publicUrl);
      patterns.push({
        protocol: url.protocol.replace(":", "") as "https" | "http",
        hostname: url.hostname,
      });
    } catch {
      /* ignore malformed URL */
    }
  }
  return patterns;
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite ships .wasm/.data assets resolved via import.meta.url — bundling
  // breaks those URLs, so it must be required at runtime instead.
  serverExternalPackages: ["@electric-sql/pglite"],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: r2ImagePatterns(),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
