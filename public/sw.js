/* Olyss Gadget service worker
 * Precaches the app shell, cache-first for product images with an expiry policy,
 * stale-while-revalidate for catalogue data, branded offline fallback.
 */

const VERSION = "v1";
const SHELL = `olyss-shell-${VERSION}`;
const IMAGES = `olyss-images-${VERSION}`;
const API = `olyss-api-${VERSION}`;
const STATIC = `olyss-static-${VERSION}`;

const IMAGE_MAX_ENTRIES = 160;
const IMAGE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const API_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

const SHELL_URLS = [
  "/",
  "/shop",
  "/deals",
  "/offline",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/favicon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      // Add individually so one 404 does not fail the whole install.
      await Promise.allSettled(
        SHELL_URLS.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => null)
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL, IMAGES, API, STATIC]);
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

/* ----------------------------- helpers ----------------------------- */

async function cachePutWithExpiry(cacheName, request, response, maxAgeMs, maxEntries) {
  const cache = await caches.open(cacheName);
  await cache.put(request, response.clone());

  if (!maxEntries) return;

  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;

  const stamped = [];
  for (const key of keys) {
    const entry = await cache.match(key);
    const raw = entry ? await entry.headers.get("x-cached-at") : null;
    stamped.push({ key, at: raw ? Number(raw) : 0 });
  }
  stamped.sort((a, b) => a.at - b.at);
  const excess = stamped.length - maxEntries;
  await Promise.all(stamped.slice(0, excess).map((s) => cache.delete(s.key)));

  // Age out old entries too.
  const cutoff = Date.now() - maxAgeMs;
  const aged = stamped.filter((s) => s.at > 0 && s.at < cutoff);
  await Promise.all(aged.map((s) => cache.delete(s.key)));
}

function withStamp(response) {
  const headers = new Headers(response.headers);
  headers.set("x-cached-at", String(Date.now()));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function isImageRequest(url) {
  return (
    url.pathname.startsWith("/_next/image") ||
    /\.(png|jpe?g|webp|avif|gif|svg|ico)$/i.test(url.pathname)
  );
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/fonts/")
  );
}

function isCatalogueApi(url) {
  return url.pathname.startsWith("/api/products") ||
    url.pathname.startsWith("/api/categories") ||
    url.pathname.startsWith("/api/deals") ||
    url.pathname.startsWith("/api/search");
}

/* ------------------------------ fetch ------------------------------ */

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation: network-first, fall back to cached shell, then branded offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request);
          if (fresh.ok) {
            const cache = await caches.open(SHELL);
            cache.put(request, fresh.clone()).catch(() => null);
          }
          return fresh;
        } catch {
          const cached = await caches.match(request);
          if (cached) return cached;
          const shell = await caches.match("/");
          if (shell) return shell;
          return (await caches.match("/offline")) ||
            new Response(
              "<!doctype html><html lang='en'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Offline — Olyss</title><body style='font-family:system-ui;background:#0b1220;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center'><div><h1>You're offline</h1><p>Reconnect to keep shopping on Olyss.</p></div></body></html>",
              { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
            );
        }
      })()
    );
    return;
  }

  // Next.js static assets + fonts: cache-first (immutable).
  if (isStaticAsset(url)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        const res = await fetch(request);
        if (res.ok) {
          const cache = await caches.open(STATIC);
          cache.put(request, res.clone()).catch(() => null);
        }
        return res;
      })()
    );
    return;
  }

  // Product images: cache-first with entry + age expiry.
  if (isImageRequest(url)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        try {
          const res = await fetch(request);
          if (res.ok) {
            await cachePutWithExpiry(IMAGES, request, withStamp(res.clone()), IMAGE_MAX_AGE_MS, IMAGE_MAX_ENTRIES);
          }
          return res;
        } catch {
          return (
            (await caches.match(request)) ||
            new Response("", { status: 504 })
          );
        }
      })()
    );
    return;
  }

  // Catalogue data: stale-while-revalidate, kept for offline product views.
  if (isCatalogueApi(url)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        const network = fetch(request)
          .then(async (res) => {
            if (res.ok) {
              await cachePutWithExpiry(API, request, withStamp(res.clone()), API_MAX_AGE_MS, 80);
            }
            return res;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(network);
          return cached;
        }
        const res = await network;
        if (res) return res;
        return new Response(JSON.stringify({ error: "offline" }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        });
      })()
    );
    return;
  }

  // Everything else (HTML fragments, RSC payloads): network-first, cache for offline.
  if (isHtmlLike(request)) {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(request);
          if (res.ok) {
            const cache = await caches.open(SHELL);
            cache.put(request, res.clone()).catch(() => null);
          }
          return res;
        } catch {
          return (await caches.match(request)) ||
            Response.error();
        }
      })()
    );
  }
});

function isHtmlLike(request) {
  const accept = request.headers.get("accept") || "";
  return accept.includes("text/html") || accept.includes("text/x-component");
}

/* ------------------------- push notifications ---------------------- */

self.addEventListener("push", (event) => {
  let data = { title: "Olyss Gadget", body: "You have a new update.", url: "/" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    if (event.data) data.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      image: data.image,
      vibrate: [80, 40, 80],
      tag: data.tag || "olyss",
      renotify: true,
      data: { url: data.url || "/" },
      actions: data.actions,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data?.url || "/";
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of all) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) await client.navigate(target);
          return;
        }
      }
      await self.clients.openWindow(target);
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
  if (event.data?.type === "CLEAR_SHELL") {
    caches.delete(SHELL);
  }
});
