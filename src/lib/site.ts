export const site = {
  name: "Olyss Gadget",
  shortName: "Olyss",
  tagline: "Real gadgets. Honest prices.",
  description:
    "Olyss Gadget sells genuine phones, tablets, smartwatches and audio — brand new, UK used and refurbished — with clear condition grades, real warranty and delivery across Nigeria from Lagos.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://olyssgadget.com",
  origin:
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://olyssgadget.com",
  locale: "en-NG",
  currency: "NGN",
  themeColor: "#2b59ff",
  backgroundLight: "#f6f7f9",
  backgroundDark: "#070b14",

  contact: {
    phone: "+234 803 000 4411",
    phoneRaw: "2348030004411",
    whatsapp: "2348030004411",
    email: "hello@olyssgadget.com",
    address: "14 Adeola Odeku Street, Victoria Island, Lagos",
    addressLine2: "Lagos Island, Lagos State, Nigeria",
    hours: [
      { day: "Monday – Friday", time: "9:00 – 18:00" },
      { day: "Saturday", time: "10:00 – 17:00" },
      { day: "Sunday", time: "Closed (WhatsApp only)" },
    ],
    mapUrl:
      "https://www.google.com/maps/search/?api=1&query=14+Adeola+Odeku+Street+Victoria+Island+Lagos",
  },

  social: {
    instagram: "https://instagram.com/olyssgadget",
    tiktok: "https://tiktok.com/@olyssgadget",
    x: "https://x.com/olyssgadget",
  },
} as const;

/** App naming — used consistently across buttons, tabs and copy. */
export const naming = {
  buyNow: "Buy Now",
  wishlist: "Wishlist",
  wishlistLong: "My Wishlist",
  finder: "Find My Gadget",
  rewards: "Olyss Rewards",
  swap: "Swap & Upgrade",
  cart: "Cart",
  orderOnWhatsApp: "Order on WhatsApp",
} as const;

/** Delivery zones shared by the storefront and admin. */
export const deliveryZones = [
  {
    id: "lagos-mainland",
    name: "Lagos Mainland",
    fee: 2500,
    eta: "Same day",
    cutoff: "2:00 PM",
    cod: true,
  },
  {
    id: "lagos-island",
    name: "Lagos Island (VI, Lekki, Ikoyi)",
    fee: 3000,
    eta: "Same day",
    cutoff: "3:00 PM",
    cod: true,
  },
  {
    id: "lagos-other",
    name: "Lagos — Other areas",
    fee: 3500,
    eta: "Next day",
    cutoff: "4:00 PM",
    cod: true,
  },
  {
    id: "nationwide",
    name: "Nationwide courier",
    fee: 5500,
    eta: "2 – 4 days",
    cutoff: "3:00 PM",
    cod: false,
  },
  {
    id: "pickup",
    name: "Store pickup — Victoria Island",
    fee: 0,
    eta: "Ready in 2 hours",
    cutoff: "Any time",
    cod: false,
  },
] as const;

export const FREE_DELIVERY_THRESHOLD = 300_000;

/**
 * Origin of the incoming request (host + protocol), falling back to the
 * configured site origin. Payment callbacks must use this instead of
 * `site.origin` — otherwise a deployed store still sends Paystack back to
 * whatever NEXT_PUBLIC_SITE_URL says (e.g. localhost from a dev machine).
 */
export function requestOrigin(request: Request): string {
  const host = request.headers.get("host")?.trim();
  if (!host) return site.origin.replace(/\/+$/, "");
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const proto =
    forwarded ||
    (host.startsWith("localhost") || host.startsWith("127.")
      ? "http"
      : "https");
  return `${proto}://${host}`.replace(/\/+$/, "");
}
