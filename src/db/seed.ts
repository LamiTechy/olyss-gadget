import { count, eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import * as schema from "@/db/schema";
import { seedProducts } from "@/db/seed-products";
import { deliveryZones } from "@/lib/site";
import type { Database } from "@/db/index";

/* ------------------------------------------------------------------ */
/* Static catalogue data                                               */
/* ------------------------------------------------------------------ */

const CATEGORIES = [
  {
    id: "phones",
    name: "Phones",
    slug: "phones",
    tagline: "Flagships to daily drivers",
    description:
      "Brand new, UK used and refurbished smartphones from Apple, Samsung, Google, Xiaomi and the brands Nigeria actually buys.",
    icon: "Smartphone",
    position: 0,
  },
  {
    id: "tablets",
    name: "Tablets",
    slug: "tablets",
    tagline: "Big screens, real work",
    description:
      "iPads and Android tablets for school, work and entertainment — sealed stock and inspected used units.",
    icon: "Tablet",
    position: 1,
  },
  {
    id: "smartwatches",
    name: "Smartwatches",
    slug: "smartwatches",
    tagline: "Fitness, sleep, alerts",
    description:
      "Apple Watch, Galaxy Watch, Garmin and budget trackers — with honest battery health on used units.",
    icon: "Watch",
    position: 2,
  },
  {
    id: "audio",
    name: "Audio",
    slug: "audio",
    tagline: "Earbuds & headphones",
    description:
      "AirPods, Galaxy Buds, Sony, JBL and Oraimo — genuine units with clear condition grades.",
    icon: "Headphones",
    position: 3,
  },
] as const;

type ReviewSeed = {
  slug: string;
  authorName: string;
  authorLocation: string;
  rating: number;
  title: string;
  body: string;
  daysAgo: number;
};

const REVIEWS: ReviewSeed[] = [
  {
    slug: "apple-iphone-15-pro-max",
    authorName: "Chinedu O.",
    authorLocation: "Lekki, Lagos",
    rating: 5,
    title: "Sealed, region-checked, exactly as described",
    body: "Picked up same day in VI. The team showed me the seal check and battery health before I paid. 5x zoom is as mad as the reviews say.",
    daysAgo: 12,
  },
  {
    slug: "apple-iphone-15-pro-max",
    authorName: "Amina B.",
    authorLocation: "Wuse II, Abuja",
    rating: 5,
    title: "Warranty card was real",
    body: "Courier got it to Abuja in two days. Warranty card and receipt in the box, no stories. Will buy again.",
    daysAgo: 26,
  },
  {
    slug: "apple-iphone-15",
    authorName: "Tunde K.",
    authorLocation: "Bodija, Ibadan",
    rating: 4,
    title: "Great phone, minor courier delay",
    body: "Phone is perfect and price beat the market. Delivery slipped by a day because of traffic, support kept me updated on WhatsApp though.",
    daysAgo: 8,
  },
  {
    slug: "samsung-galaxy-s24-ultra",
    authorName: "Eze N.",
    authorLocation: "GRA, Port Harcourt",
    rating: 5,
    title: "S Pen and all",
    body: "Brand new unit, IMEI checked in front of me. The free screen protector they fitted was a nice touch.",
    daysAgo: 19,
  },
  {
    slug: "samsung-galaxy-s24-ultra",
    authorName: "Funmi A.",
    authorLocation: "Ikoyi, Lagos",
    rating: 5,
    title: "Camera is ridiculous",
    body: "Zoom tests before and after purchase in store. Very happy — the grey color looks better in person.",
    daysAgo: 33,
  },
  {
    slug: "google-pixel-8-pro",
    authorName: "Ibrahim S.",
    authorLocation: "Nassarawa, Kano",
    rating: 5,
    title: "Cleanest used phone I've bought",
    body: "Graded UK used, battery health 94%. Inspection sheet in the box matched exactly what they advertised.",
    daysAgo: 15,
  },
  {
    slug: "samsung-galaxy-a55",
    authorName: "Blessing E.",
    authorLocation: "Ajah, Lagos",
    rating: 5,
    title: "Value for money",
    body: "Bought for my sister. Smooth, no bloatware issues, and delivery to Ajah was same day before the 2pm cutoff.",
    daysAgo: 5,
  },
  {
    slug: "xiaomi-redmi-note-13-pro",
    authorName: "Kelechi M.",
    authorLocation: "Awka, Anambra",
    rating: 4,
    title: "Charges fast, screen is lovely",
    body: "67W charger included as promised. Only wish it came with a case — otherwise excellent.",
    daysAgo: 22,
  },
  {
    slug: "apple-ipad-10th-gen",
    authorName: "Sarah O.",
    authorLocation: "Yaba, Lagos",
    rating: 5,
    title: "Lecturer-approved",
    body: "Bought for classes, works with the pencil they recommended. Sealed unit, fair price compared to Computer Village.",
    daysAgo: 10,
  },
  {
    slug: "apple-watch-series-10-46mm",
    authorName: "Damilola A.",
    authorLocation: "Surulere, Lagos",
    rating: 5,
    title: "The bigger screen is worth it",
    body: "Setup done in store, paired with my iPhone in minutes. Band size was correct too.",
    daysAgo: 7,
  },
  {
    slug: "apple-airpods-pro-2-usb-c",
    authorName: "Victor U.",
    authorLocation: "Gwarinpa, Abuja",
    rating: 5,
    title: "Genuine, serial checked",
    body: "They checked the serial with me on Apple's site before I left. ANC is super.",
    daysAgo: 17,
  },
  {
    slug: "sony-wh-1000xm5",
    authorName: "Ngozi I.",
    authorLocation: "New Haven, Enugu",
    rating: 5,
    title: "Flight-silencing headphones",
    body: "Bought before a trip. Battery lasted the whole week as advertised. Box and cables complete.",
    daysAgo: 29,
  },
  {
    slug: "jbl-live-770nc",
    authorName: "Musa A.",
    authorLocation: "Zaria, Kaduna",
    rating: 4,
    title: "Comfortable for long study sessions",
    body: "Battery is real, multipoint pairing works with my laptop and phone. Padded well.",
    daysAgo: 24,
  },
  {
    slug: "tecno-camon-30",
    authorName: "Ifeanyi B.",
    authorLocation: "Abakpa, Enugu",
    rating: 5,
    title: "Camera convinced me",
    body: "Night mode samples they showed me in store matched what I'm getting. Smooth for the price.",
    daysAgo: 6,
  },
  {
    slug: "nokia-105-2023",
    authorName: "Grace A.",
    authorLocation: "Maitama, Abuja",
    rating: 5,
    title: "Battery for days",
    body: "Bought as a backup line. Week one and it hasn't needed charging. Exactly what I wanted.",
    daysAgo: 31,
  },
  {
    slug: "garmin-venu-3",
    authorName: "Samuel T.",
    authorLocation: "GRA, Ibadan",
    rating: 5,
    title: "Trainer loves it",
    body: "Heart rate matches my chest strap within a beat. Strap sizes were explained clearly before I chose.",
    daysAgo: 13,
  },
  {
    slug: "samsung-galaxy-tab-s9-fe",
    authorName: "Halima Y.",
    authorLocation: "Barnawa, Kaduna",
    rating: 4,
    title: "Good for online classes",
    body: "Screen is bright enough for Zoom, and the S Pen was included as listed. Delivery was on time.",
    daysAgo: 20,
  },
  {
    slug: "oppo-reno-11",
    authorName: "Peter D.",
    authorLocation: "Uyo, Akwa Ibom",
    rating: 5,
    title: "Charges before I finish dressing",
    body: "SuperVOOC is no joke. Unit was clean, no scratches anywhere on the body.",
    daysAgo: 9,
  },
];

const PROMOS = [
  {
    id: "promo-welcome10",
    code: "WELCOME10",
    percentOff: 10,
    amountOff: null,
    minSpend: 50_000,
    maxDiscount: 20_000,
    active: true,
    usageLimit: 500,
    expiresAt: null as Date | null,
  },
  {
    id: "promo-lagos5",
    code: "LAGOS5",
    percentOff: null,
    amountOff: 5_000,
    minSpend: 150_000,
    maxDiscount: null,
    active: true,
    usageLimit: 200,
    expiresAt: null as Date | null,
  },
  {
    id: "promo-weekend15",
    code: "WEEKEND15",
    percentOff: 15,
    amountOff: null,
    minSpend: 300_000,
    maxDiscount: 60_000,
    active: true,
    usageLimit: 100,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  },
];

const BUNDLES = [
  {
    id: "bundle-study-sound",
    name: "Study & Sound",
    description: "Samsung Galaxy A15 plus Oraimo FreePods 4 — the semester starter pack.",
    slugs: ["samsung-galaxy-a15", "oraimo-freepods-4"],
    discount: 15_000,
    position: 0,
  },
  {
    id: "bundle-fitness-pack",
    name: "Fitness Pack",
    description: "Galaxy Watch 7 paired with Galaxy Buds3 Pro — track the workout, hear the coach.",
    slugs: ["samsung-galaxy-watch-7-44mm", "samsung-galaxy-buds3-pro"],
    discount: 40_000,
    position: 1,
  },
];

const ADMIN = {
  id: "admin",
  name: "Olyss Admin",
  email: "admin@olyssgadget.com",
  password: "OlyssDemo123!",
  phone: "+2348030004411",
};

/* ------------------------------------------------------------------ */

function searchTextFor(p: (typeof seedProducts)[number]) {
  return [
    p.name,
    p.brand,
    p.category,
    p.condition.replace(/_/g, " "),
    p.summary,
    p.tags.join(" "),
    p.keySpecs.join(" "),
  ]
    .join(" ")
    .toLowerCase();
}

/**
 * Inserts the demo catalogue once, on an empty database. Returns true when
 * seeding actually ran. Called automatically after migrations on boot.
 */
export async function ensureSeeded(db: Database): Promise<boolean> {
  const existing = await db.select({ n: count() }).from(schema.products);
  if ((existing[0]?.n ?? 0) > 0) return false;

  const bySlug = new Map(seedProducts.map((p) => [p.slug, p]));

  await db.transaction(async (tx) => {
    await tx.insert(schema.categories).values(CATEGORIES.map((c) => ({ ...c })));

    await tx.insert(schema.products).values(
      seedProducts.map((p, i) => ({
        id: p.slug,
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        categoryId: p.category,
        condition: p.condition,
        summary: p.summary,
        description: p.description,
        specs: p.specs,
        keySpecs: p.keySpecs,
        images: p.images,
        price: p.price,
        compareAtPrice: p.compareAtPrice ?? null,
        stock: p.stock,
        warrantyMonths: p.warrantyMonths,
        tags: p.tags,
        batteryHealth: p.batteryHealth ?? null,
        inspection: p.inspection ?? null,
        networkLock: p.networkLock ?? null,
        accountLock: p.accountLock ?? null,
        rating: 0,
        reviewCount: 0,
        soldCount: 15 + ((i * 37) % 240),
        viewCount: 120 + ((i * 53) % 900),
        featured: p.featured ?? false,
        justDropped: p.justDropped ?? false,
        searchText: searchTextFor(p),
      }))
    );

    await tx.insert(schema.productVariants).values(
      seedProducts.flatMap((p) =>
        p.variants.map((v, idx) => ({
          id: `${p.slug}-v${idx + 1}`,
          productId: p.slug,
          storage: v.storage ?? null,
          ram: v.ram ?? null,
          colour: v.colour,
          price: v.price ?? p.price,
          stock: v.stock,
          sku: `${p.slug}:${v.storage ?? "-"}:${v.ram ?? "-"}:${v.colour}`.toUpperCase(),
          position: idx,
        }))
      )
    );

    await tx.insert(schema.reviews).values(
      REVIEWS.map((r, i) => ({
        id: `rev-${i + 1}`,
        productId: r.slug,
        authorName: r.authorName,
        authorLocation: r.authorLocation,
        rating: r.rating,
        title: r.title,
        body: r.body,
        status: "approved" as const,
        createdAt: new Date(Date.now() - r.daysAgo * 24 * 60 * 60 * 1000),
      }))
    );

    // Roll review stats up onto the product rows.
    const stats = new Map<string, { sum: number; n: number }>();
    for (const r of REVIEWS) {
      const s = stats.get(r.slug) ?? { sum: 0, n: 0 };
      s.sum += r.rating;
      s.n += 1;
      stats.set(r.slug, s);
    }
    for (const [slug, s] of stats) {
      await tx
        .update(schema.products)
        .set({ rating: Math.round((s.sum / s.n) * 10) / 10, reviewCount: s.n })
        .where(eq(schema.products.id, slug));
    }

    await tx.insert(schema.promoCodes).values(PROMOS);

    const featuredSlugs = seedProducts
      .filter((p) => p.featured)
      .slice(0, 6)
      .map((p) => p.slug);
    await tx.insert(schema.flashSales).values({
      id: "flash-weekend",
      title: "Weekend Flash Sale",
      subtitle: "10% off hand-picked gadgets — while stocks last",
      productIds: featuredSlugs,
      percentOff: 10,
      startsAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      endsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      active: true,
      position: 0,
    });

    await tx.insert(schema.bundles).values(
      BUNDLES.map((b) => {
        const items = b.slugs.map((s) => bySlug.get(s)!);
        const compareAt = items.reduce((sum, p) => sum + p.price, 0);
        return {
          id: b.id,
          name: b.name,
          description: b.description,
          productIds: b.slugs,
          price: compareAt - b.discount,
          compareAtPrice: compareAt,
          active: true,
          position: b.position,
        };
      })
    );

    await tx.insert(schema.deliveryZones).values(
      deliveryZones.map((z, i) => ({
        id: z.id,
        name: z.name,
        fee: z.fee,
        eta: z.eta,
        cutoff: z.cutoff,
        cod: z.cod,
        active: true,
        position: i,
      }))
    );

    await tx.insert(schema.users).values({
      id: ADMIN.id,
      name: ADMIN.name,
      email: ADMIN.email,
      passwordHash: bcrypt.hashSync(ADMIN.password, 10),
      role: "admin",
      phone: ADMIN.phone,
      emailVerified: new Date(),
    });
  });

  console.log(
    `[seed] ${seedProducts.length} products, ${REVIEWS.length} reviews, promos, flash sale, bundles and zones inserted.`
  );
  console.log(`[seed] admin login → ${ADMIN.email} / ${ADMIN.password}`);
  return true;
}
