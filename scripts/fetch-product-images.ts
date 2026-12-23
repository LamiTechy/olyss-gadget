/**
 * Downloads real, freely-licensed product photography into
 * /public/products/<slug>-{1,2,3}.jpg. Sources, in order:
 *
 *   1. The product's Wikipedia article gallery
 *   2. The product's Wikimedia Commons category
 *   3. Commons REST search (separate service from the flaky CirrusSearch)
 *   4. A generated palette placeholder (always JPEG so seed URLs stay stable)
 *
 * Usage:
 *   npm run images:fetch                # all products (skips existing files)
 *   npm run images:fetch -- --force     # re-download everything
 *   npm run images:fetch -- --need      # only products with < 3 real photos
 *   npm run images:fetch -- iphone 15   # only slugs containing a filter
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { seedProducts, type SeedProduct } from "../src/db/seed-products";

const UA = "OlyssGadgetImageBot/1.0 (https://olyssgadget.com; hello@olyssgadget.com)";
const OUT_DIR = path.join(process.cwd(), "public", "products");
const CREDITS_PATH = path.join(OUT_DIR, "CREDITS.json");
const SLOTS = 3;
const SIZE = 1000;

type Credit = {
  slug: string;
  slot: number;
  file: string;
  title: string;
  author: string;
  license: string;
  source: string;
};

type Candidate = {
  title: string;
  thumbUrl: string;
  width: number;
  matchCount: number;
  strict: boolean;
  author: string;
  license: string;
  source: string;
};

/* ------------------------------ helpers ------------------------------ */

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Retry transient API failures (Commons reports load as "too busy"). */
async function withRetry<T>(fn: () => Promise<T>, attempts = 4): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (i === attempts - 1) break;
      const delay = 1200 * 2 ** i;
      console.warn(`  … retry ${i + 1} in ${delay}ms (${(error as Error).message})`);
      await sleep(delay);
    }
  }
  throw lastError;
}

const stripHtml = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const compact = (s: string) => s.replace(/[^a-z0-9]+/g, "");

/** Model tokens from a product name — storage and grade noise removed. */
function modelTokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/\d+\s?(gb|tb)/g, " ")
    .replace(/uk[\s-]*used|refurbished|open[\s-]*box|brand[\s-]*new|sealed/g, " ")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

const NOISE = new Set(["new", "used", "uk", "refurbished", "open", "box", "sealed", "gb", "tb"]);

const hasDigits = (t: string) => /\d/.test(t);

function wordMatch(haystack: string, token: string) {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`).test(haystack);
}

/**
 * Score a file title against a product. null = not a match.
 * `relaxDigits` is for files pulled from the product's own Wikipedia gallery,
 * where generic titles ("Apple Watch (42mm & 46mm)") hide the model number.
 */
function scoreTitle(
  title: string,
  name: string,
  relaxDigits = false,
  guard = false
): { matchCount: number; strict: boolean } | null {
  const tokens = modelTokens(name).filter((t) => !NOISE.has(t));
  if (tokens.length === 0) return null;

  const hay = title
    .toLowerCase()
    .replace(/[_\[\]]/g, " ")
    .replace(/\.(jpe?g|png|webp|tiff?)$/i, "");
  const hayCompact = compact(hay);

  const anchor = tokens[0]!;
  if (!wordMatch(hay, anchor)) return null;

  const otherTokens = tokens.filter((t) => !hasDigits(t));

  let matched = 0;
  let digitsOk = true;
  const matchedDigitNums = new Set<number>();
  for (const t of tokens) {
    if (hasDigits(t)) {
      if (wordMatch(hay, t)) {
        matched++;
        const n = t.match(/\d+/)?.[0];
        if (n) matchedDigitNums.add(Number(n));
      } else {
        digitsOk = false;
      }
    } else if (wordMatch(hay, t) || hayCompact.includes(compact(t))) {
      matched++;
    }
  }

  const otherMatched = otherTokens.filter(
    (t) => wordMatch(hay, t) || hayCompact.includes(compact(t))
  ).length;
  const ratio = otherTokens.length ? otherMatched / otherTokens.length : 1;

  const digitsPass = digitsOk || relaxDigits;
  const strict = digitsOk && ratio >= 0.5;
  const ok = digitsPass && (ratio >= 0.5 || matched >= 2);
  if (!ok) return null;

  // Guard: when a model number is missing, the title must not flaunt a
  // different one ("Series 4" for a Series 10 product).
  if (guard && !digitsOk) {
    const titleNums = [...hay.matchAll(/\d+/g)].map((m) => Number(m[0]));
    if (titleNums.some((n) => !matchedDigitNums.has(n))) return null;
  }

  return { matchCount: matched, strict };
}

const BAD_TITLE =
  /(logo|wordmark|icon|emoji|diagram|chart|screenshot|patent|teardown|disassembl|manual|booklet|advertisement|billboard|poster|sticker|packaging|box art|press release|cover|wallpaper|lock screen|vector|render)/i;

const OK_EXT = /\.(jpe?g|png|webp)$/i;
const OK_MIME = /^image\/(jpeg|png|webp)$/i;

const digitTokensOf = (name: string) => modelTokens(name).filter(hasDigits);

/** Model numbers only — excludes size tokens like "46mm". */
const modelDigitTokensOf = (name: string) =>
  digitTokensOf(name).filter((t) => !/\d+(mm|cm|in)$/.test(t));

/**
 * Query/guess variants for a product, best-first: exact name, brand-prefixed,
 * without parentheticals, digits glued ("Watch 7" → "Watch7"), then
 * progressively shorter (down to 2 tokens) — e.g. "AirPods Pro 2 (USB-C)"
 * eventually reaches the real article/category "AirPods Pro".
 */
function nameVariants(product: SeedProduct): string[] {
  const base = product.name
    .replace(/\d+\s?(gb|tb)/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const withBrand = base.toLowerCase().startsWith(product.brand.toLowerCase())
    ? base
    : `${product.brand} ${base}`;

  const variants: string[] = [];
  const push = (v: string) => {
    const clean = v.replace(/\s+/g, " ").trim();
    if (clean && !variants.includes(clean)) variants.push(clean);
  };

  push(base);
  push(withBrand);
  push(base.replace(/\([^)]*\)/g, " "));
  push(withBrand.replace(/\([^)]*\)/g, " "));
  push(base.replace(/\s+(\d)/g, "$1"));

  const tokens = base.split(/\s+/);
  for (let n = tokens.length - 1; n >= 2; n--) push(tokens.slice(0, n).join(" "));

  return variants.slice(0, 7);
}

/** Rank + dedupe + global-use filter, keep the best `n`. */
function pick(all: Candidate[], usedTitles: Set<string>, n: number): Candidate[] {
  const seen = new Set<string>();
  return all
    .filter((c) => {
      if (usedTitles.has(c.title) || seen.has(c.title)) return false;
      seen.add(c.title);
      return true;
    })
    .sort(
      (a, b) =>
        Number(b.strict) - Number(a.strict) ||
        b.matchCount - a.matchCount ||
        b.width - a.width
    )
    .slice(0, n);
}

const metaOf = (info: Record<string, unknown>) => {
  const meta = (info.extmetadata ?? {}) as Record<string, { value?: string }>;
  return {
    author: stripHtml(meta.Artist?.value ?? meta.Credit?.value ?? "Unknown"),
    license: stripHtml(meta.LicenseShortName?.value ?? "See source"),
  };
};

/* --------------------- source 1: Wikipedia galleries ------------------ */

/** Resolve file titles → scored candidates via the imageinfo API. */
async function imageinfoCandidates(
  fileTitles: string[],
  name: string,
  relaxDigits: boolean,
  guard = false
): Promise<Candidate[]> {
  if (fileTitles.length === 0) return [];

  const infoUrl = new URL("https://en.wikipedia.org/w/api.php");
  infoUrl.searchParams.set("action", "query");
  infoUrl.searchParams.set("titles", fileTitles.join("|"));
  infoUrl.searchParams.set("prop", "imageinfo");
  infoUrl.searchParams.set("iiprop", "url|mime|size|extmetadata");
  infoUrl.searchParams.set("iiurlwidth", String(Math.round(SIZE * 1.2)));
  infoUrl.searchParams.set("format", "json");
  infoUrl.searchParams.set("formatversion", "2");

  const infoRes = await fetch(infoUrl, { headers: { "User-Agent": UA } });
  if (!infoRes.ok) throw new Error(`imageinfo ${infoRes.status}`);
  const infoData = (await infoRes.json()) as {
    query?: { pages?: Array<Record<string, unknown>> };
  };

  const out: Candidate[] = [];
  for (const page of infoData.query?.pages ?? []) {
    const title = String(page.title ?? "").replace(/^File:/, "");
    const info = (page.imageinfo as Array<Record<string, unknown>> | undefined)?.[0];
    if (!info) continue;
    if (!OK_MIME.test(String(info.mime ?? ""))) continue;
    const width = Number(info.width ?? 0);
    if (width < 500) continue;
    const scored = scoreTitle(title, name, relaxDigits, guard);
    if (!scored) continue;
    const { author, license } = metaOf(info);
    if (/fair|non-?free/i.test(license)) continue;
    const thumb = String(info.thumburl ?? info.url ?? "");
    if (!thumb) continue;
    out.push({
      title,
      thumbUrl: thumb,
      width,
      matchCount: scored.matchCount,
      strict: scored.strict,
      author,
      license,
      source: `https://commons.wikimedia.org/wiki/${encodeURIComponent(
        title.replace(/ /g, "_")
      )}`,
    });
  }
  return out;
}

async function wikiArticleCandidates(product: SeedProduct): Promise<Candidate[]> {
  let canonical: string | null = null;

  for (const guess of nameVariants(product)) {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(guess.replace(/ /g, "_"))}`,
      { headers: { "User-Agent": UA } }
    );
    if (res.status === 404 || res.status === 400) continue;
    if (!res.ok) throw new Error(`wiki summary ${res.status}`);
    const data = (await res.json()) as { title?: string; type?: string };
    if (data.title && data.type !== "disambiguation") {
      canonical = data.title;
      break;
    }
  }
  if (!canonical) return [];

  const listUrl = new URL("https://en.wikipedia.org/w/api.php");
  listUrl.searchParams.set("action", "query");
  listUrl.searchParams.set("titles", canonical);
  listUrl.searchParams.set("prop", "images");
  listUrl.searchParams.set("imlimit", "50");
  listUrl.searchParams.set("format", "json");
  listUrl.searchParams.set("formatversion", "2");

  const listRes = await fetch(listUrl, { headers: { "User-Agent": UA } });
  if (!listRes.ok) throw new Error(`wiki images ${listRes.status}`);
  const listData = (await listRes.json()) as {
    query?: { pages?: Array<{ images?: Array<{ title: string }> }> };
  };
  const files = (listData.query?.pages?.[0]?.images ?? [])
    .map((i) => i.title)
    .filter((t) => OK_EXT.test(t) && !BAD_TITLE.test(t))
    .filter((t) => scoreTitle(t, product.name, true, true) !== null)
    .slice(0, 6);

  return imageinfoCandidates(files, product.name, true, true);
}

/* --------------- source 2: Commons categories (non-search) ----------- */

async function commonsCategoryCandidates(product: SeedProduct): Promise<Candidate[]> {
  const out: Candidate[] = [];
  const digits = modelDigitTokensOf(product.name);

  for (const variant of nameVariants(product)) {
    const lower = variant.toLowerCase();
    // Trust relaxed model-number matching only when the category name itself
    // carries every model number of the product ("…Series 10", "…WH-1000XM5").
    const trusted = digits.every((t) => wordMatch(lower, t));

    const url = new URL("https://commons.wikimedia.org/w/api.php");
    url.searchParams.set("action", "query");
    url.searchParams.set("list", "categorymembers");
    url.searchParams.set("cmtitle", `Category:${variant}`);
    url.searchParams.set("cmtype", "file");
    url.searchParams.set("cmlimit", "50");
    url.searchParams.set("format", "json");
    url.searchParams.set("formatversion", "2");

    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) throw new Error(`commons category ${res.status}`);
    const data = (await res.json()) as {
      error?: { code?: string; info?: string };
      query?: { categorymembers?: Array<{ title: string }> };
    };
    if (data.error) throw new Error(data.error.code ?? data.error.info ?? "commons error");

    const files = (data.query?.categorymembers ?? [])
      .map((m) => m.title)
      .filter((t) => OK_EXT.test(t) && !BAD_TITLE.test(t))
      .filter((t) => scoreTitle(t, product.name, trusted) !== null);

    if (files.length > 0) {
      out.push(...(await imageinfoCandidates(files.slice(0, 6), product.name, trusted)));
      if (out.length >= SLOTS) break;
    }
    await sleep(150);
  }
  return out;
}

/* -------------- source 3: Commons REST search (non-Cirrus) ----------- */

/**
 * The classic action-API search runs on CirrusSearch, which spends a lot of
 * time "too busy". The newer REST search endpoint is a separate service and
 * stays up — it just doesn't return imageinfo, so we resolve that next.
 */
async function commonsRestSearchCandidates(product: SeedProduct): Promise<Candidate[]> {
  const out: Candidate[] = [];

  for (const query of nameVariants(product)) {
    const url = new URL("https://commons.wikimedia.org/w/rest.php/v1/search/page");
    url.searchParams.set("q", query);
    url.searchParams.set("limit", "20");

    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) throw new Error(`commons rest search ${res.status}`);
    const data = (await res.json()) as { pages?: Array<{ title: string }> };

    const files = (data.pages ?? [])
      .map((p) => p.title)
      .filter((t) => t.startsWith("File:"))
      .filter((t) => OK_EXT.test(t) && !BAD_TITLE.test(t))
      .filter((t) => scoreTitle(t, product.name) !== null);

    if (files.length > 0) {
      out.push(...(await imageinfoCandidates(files.slice(0, 6), product.name, false)));
      if (out.length >= SLOTS) break;
    }
    await sleep(250);
  }
  return out;
}

/* ------------------------- image processing -------------------------- */

async function downloadToJpg(url: string, outPath: string) {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`download ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await sharp(buf, { failOn: "none" })
    .flatten({ background: "#ffffff" })
    .resize(SIZE, SIZE, {
      fit: "contain",
      background: { r: 255, g: 255, b: 255, alpha: 1 },
      position: "centre",
    })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(outPath);
}

function escapeXml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrap(text: string, max = 15): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max && line) {
      lines.push(line.trim());
      line = w;
    } else {
      line = `${line} ${w}`;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines.slice(0, 3);
}

/** Generated stand-in when no usable photo exists for a slot. */
async function writePlaceholder(outPath: string, product: SeedProduct, slot: number) {
  const { body, accent } = product.palette;
  const lines = wrap(product.name);
  const startY = 560 - (lines.length - 1) * 30;
  const text = lines
    .map(
      (l, i) =>
        `<text x="500" y="${startY + i * 62}" text-anchor="middle" font-family="sans-serif" font-size="54" font-weight="700" fill="#ffffff">${escapeXml(
          l
        )}</text>`
    )
    .join("");
  const label =
    slot === 1 ? product.brand : slot === 2 ? "Alternate view" : "In the box";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${body}"/>
        <stop offset="1" stop-color="${body}" stop-opacity="0.72"/>
      </linearGradient>
    </defs>
    <rect width="${SIZE}" height="${SIZE}" fill="url(#g)"/>
    <rect x="368" y="220" width="264" height="460" rx="36" fill="none" stroke="${accent}" stroke-width="10" opacity="0.9"/>
    <circle cx="500" cy="430" r="46" fill="none" stroke="${accent}" stroke-width="8" opacity="0.9"/>
    <text x="500" y="180" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="600" fill="#ffffff" opacity="0.85">${escapeXml(
      label
    )}</text>
    ${text}
    <text x="500" y="880" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="500" fill="#ffffff" opacity="0.7">Olyss Gadget</text>
  </svg>`;

  await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile(outPath);
}

/* ------------------------------ main --------------------------------- */

async function processProduct(product: SeedProduct, usedTitles: Set<string>): Promise<Credit[]> {
  const collected: Candidate[] = [];

  try {
    collected.push(...(await withRetry(() => wikiArticleCandidates(product), 2)));
  } catch (error) {
    console.warn(`  ! wikipedia failed: ${(error as Error).message}`);
  }

  if (collected.length < SLOTS) {
    try {
      collected.push(...(await withRetry(() => commonsCategoryCandidates(product), 2)));
    } catch (error) {
      console.warn(`  ! commons category failed: ${(error as Error).message}`);
    }
  }

  if (collected.length < SLOTS) {
    try {
      collected.push(...(await withRetry(() => commonsRestSearchCandidates(product), 3)));
    } catch (error) {
      console.warn(`  ! commons search failed: ${(error as Error).message}`);
    }
  }

  const picked = pick(collected, usedTitles, SLOTS);
  const credits: Credit[] = [];

  for (let slot = 1; slot <= SLOTS; slot++) {
    const file = `${product.slug}-${slot}.jpg`;
    const outPath = path.join(OUT_DIR, file);
    const candidate = picked[slot - 1];

    if (candidate) {
      try {
        await withRetry(() => downloadToJpg(candidate.thumbUrl, outPath), 3);
        usedTitles.add(candidate.title);
        credits.push({
          slug: product.slug,
          slot,
          file,
          title: candidate.title,
          author: candidate.author,
          license: candidate.license,
          source: candidate.source,
        });
        console.log(`  ✓ ${file}  ←  ${candidate.title} (${candidate.license})`);
        continue;
      } catch (error) {
        console.warn(`  ! download failed for ${file}: ${(error as Error).message}`);
      }
    }
    await writePlaceholder(outPath, product, slot);
    console.log(`  ○ ${file}  ←  generated placeholder`);
  }

  return credits;
}

async function main() {
  const args = process.argv.slice(2);
  const needOnly = args.includes("--need"); // only products with < 3 real photos
  const force = args.includes("--force") || needOnly;
  const filters = args.filter((a) => !a.startsWith("--"));

  await mkdir(OUT_DIR, { recursive: true });

  let credits: Credit[] = [];
  try {
    credits = JSON.parse(await readFile(CREDITS_PATH, "utf8")) as Credit[];
  } catch {
    credits = [];
  }

  const creditCount = new Map<string, number>();
  for (const c of credits) creditCount.set(c.slug, (creditCount.get(c.slug) ?? 0) + 1);

  const targets = seedProducts.filter((p) => {
    if (filters.length > 0 && !filters.some((f) => p.slug.includes(f))) return false;
    if (needOnly && (creditCount.get(p.slug) ?? 0) >= SLOTS) return false;
    return true;
  });
  console.log(`Fetching images for ${targets.length} product(s)…`);

  const usedTitles = new Set(credits.map((c) => c.title));
  const kept: Credit[] = [];

  for (const product of targets) {
    console.log(`\n${product.slug}`);

    const allExist = await Promise.all(
      [1, 2, 3].map(async (slot) => {
        try {
          await readFile(path.join(OUT_DIR, `${product.slug}-${slot}.jpg`));
          return true;
        } catch {
          return false;
        }
      })
    );

    if (!force && allExist.every(Boolean)) {
      console.log("  = already present, skipping");
      kept.push(...credits.filter((c) => c.slug === product.slug));
      continue;
    }

    // Re-processing: release titles this product claimed last run.
    for (const prior of credits.filter((c) => c.slug === product.slug)) {
      usedTitles.delete(prior.title);
    }

    const fresh = await processProduct(product, usedTitles);
    kept.push(...fresh);
    await sleep(400);
  }

  // Keep credits for products outside this run (e.g. filtered invocations).
  const targetSlugs = new Set(targets.map((t) => t.slug));
  const untouched = credits.filter((c) => !targetSlugs.has(c.slug));
  const finalCredits = [...untouched, ...kept].sort(
    (a, b) => a.slug.localeCompare(b.slug) || a.slot - b.slot
  );
  await writeFile(CREDITS_PATH, `${JSON.stringify(finalCredits, null, 2)}\n`);
  console.log(`\nDone. ${finalCredits.length} photo credits recorded in public/products/CREDITS.json`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
