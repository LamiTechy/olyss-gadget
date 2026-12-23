import type { productCondition } from "@/db/schema";

export type SeedCondition = (typeof productCondition.enumValues)[number];

export type SeedVariant = {
  storage?: string | null;
  ram?: string | null;
  colour: string;
  price?: number;
  stock: number;
};

export type SeedSpec = { group: string; items: { label: string; value: string }[] };

export type SeedImage = { url: string; alt: string; type: "image" | "video" };

export type SeedProduct = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  condition: SeedCondition;
  summary: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  warrantyMonths: number;
  tags: string[];
  keySpecs: string[];
  specs: SeedSpec[];
  variants: SeedVariant[];
  images: SeedImage[];
  batteryHealth?: number | null;
  inspection?: { label: string; status: "pass" | "note" }[] | null;
  networkLock?: string | null;
  accountLock?: string | null;
  featured?: boolean;
  justDropped?: boolean;
  /** Drives the generated placeholder photography. */
  palette: { body: string; accent: string };
};

const images = (slug: string, alts: [string, string, string]): SeedImage[] => [
  { url: `/products/${slug}-1.jpg`, alt: alts[0], type: "image" },
  { url: `/products/${slug}-2.jpg`, alt: alts[1], type: "image" },
  { url: `/products/${slug}-3.jpg`, alt: alts[2], type: "image" },
];

/** Inspection checklist used by every used device. */
const usedInspection = () => [
  { label: "Screen — no dead pixels, no burn-in", status: "pass" as const },
  { label: "Body — light micro-scratches only", status: "note" as const },
  { label: "All cameras focus and capture", status: "pass" as const },
  { label: "Face ID / Touch ID working", status: "pass" as const },
  { label: "Speakers, mic and haptics working", status: "pass" as const },
  { label: "Charging port holds firm", status: "pass" as const },
];

const phoneDisplay = (size: string, type: string, refresh: string): SeedSpec => ({
  group: "Display",
  items: [
    { label: "Screen size", value: size },
    { label: "Panel", value: type },
    { label: "Refresh rate", value: refresh },
  ],
});

const phoneBattery = (mah: string, charging: string, wireless?: string): SeedSpec => ({
  group: "Battery & charging",
  items: [
    { label: "Battery", value: mah },
    { label: "Wired charging", value: charging },
    ...(wireless ? [{ label: "Wireless", value: wireless }] : []),
  ],
});

const phoneConnectivity = (sim: string, network: string, extra?: string): SeedSpec => ({
  group: "Connectivity",
  items: [
    { label: "SIM", value: sim },
    { label: "Network", value: network },
    ...(extra ? [{ label: extra.split("|")[0]!, value: extra.split("|")[1]! }] : []),
    { label: "Ports", value: "USB-C" },
  ],
});

export const seedProducts: SeedProduct[] = [
  /* ----------------------------- PHONES ----------------------------- */
  {
    slug: "apple-iphone-15-pro-max",
    name: "iPhone 15 Pro Max",
    brand: "Apple",
    category: "phones",
    condition: "new",
    summary: "Titanium body, A17 Pro chip and the 5x tetraprism telephoto.",
    description:
      "The iPhone 15 Pro Max pairs a titanium frame with the A17 Pro chip, so games run at console quality and the camera system finally gets a true 5x optical zoom. Every unit we sell is sealed, region-checked and covered by our 12-month Olyss warranty.",
    price: 1_850_000,
    stock: 6,
    warrantyMonths: 12,
    tags: ["featured", "iphones", "just-dropped", "flagship"],
    keySpecs: [
      "6.7-inch Super Retina XDR, 120Hz",
      "A17 Pro chip · 8GB RAM",
      "48MP main + 5x telephoto",
      "Up to 29 hours video playback",
    ],
    specs: [
      phoneDisplay("6.7-inch", "Super Retina XDR OLED", "120Hz ProMotion"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple A17 Pro" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "256GB / 512GB / 1TB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "48MP + 12MP ultrawide + 12MP 5x telephoto" },
          { label: "Front", value: "12MP TrueDepth" },
          { label: "Video", value: "4K60 Dolby Vision, ProRes" },
        ],
      },
      phoneBattery("4441mAh", "27W wired", "15W MagSafe"),
      phoneConnectivity("Nano-SIM + eSIM", "5G", "USB-C|USB 3 (10Gb/s)"),
    ],
    variants: [
      { storage: "256GB", ram: "8GB", colour: "Natural Titanium", stock: 3 },
      { storage: "256GB", ram: "8GB", colour: "Black Titanium", stock: 2 },
      { storage: "512GB", ram: "8GB", colour: "Natural Titanium", price: 2_150_000, stock: 1 },
    ],
    images: images("apple-iphone-15-pro-max", [
      "iPhone 15 Pro Max in Natural Titanium, front view",
      "iPhone 15 Pro Max titanium back with camera module",
      "iPhone 15 Pro Max box contents with USB-C cable",
    ]),
    featured: true,
    justDropped: true,
    palette: { body: "#b8b2a6", accent: "#8c8577" },
  },
  {
    slug: "apple-iphone-15",
    name: "iPhone 15",
    brand: "Apple",
    category: "phones",
    condition: "new",
    summary: "Dynamic Island, 48MP main camera and USB-C in colour.",
    description:
      "iPhone 15 brings the Dynamic Island, a 48MP main camera with 2x telephoto crop and USB-C to the everyday iPhone. Bright, light and easy to live with — and it arrives sealed with a full 12-month warranty.",
    price: 1_150_000,
    compareAtPrice: 1_250_000,
    stock: 9,
    warrantyMonths: 12,
    tags: ["iphones", "on-sale", "featured"],
    keySpecs: [
      "6.1-inch Super Retina XDR",
      "A16 Bionic chip",
      "48MP main camera with 2x zoom",
      "USB-C · up to 20 hours video",
    ],
    specs: [
      phoneDisplay("6.1-inch", "Super Retina XDR OLED", "60Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple A16 Bionic" },
          { label: "RAM", value: "6GB" },
          { label: "Storage", value: "128GB / 256GB / 512GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "48MP main + 12MP ultrawide" },
          { label: "Front", value: "12MP TrueDepth" },
          { label: "Video", value: "4K60 Dolby Vision" },
        ],
      },
      phoneBattery("3349mAh", "20W wired", "15W MagSafe"),
      phoneConnectivity("Nano-SIM + eSIM", "5G"),
    ],
    variants: [
      { storage: "128GB", ram: "6GB", colour: "Blue", stock: 4 },
      { storage: "128GB", ram: "6GB", colour: "Pink", stock: 3 },
      { storage: "256GB", ram: "6GB", colour: "Black", price: 1_320_000, stock: 2 },
    ],
    images: images("apple-iphone-15", [
      "iPhone 15 in blue, front view with Dynamic Island",
      "iPhone 15 colour-matched aluminium back",
      "iPhone 15 unboxed with woven USB-C cable",
    ]),
    featured: true,
    palette: { body: "#a9c4e0", accent: "#7fa4c9" },
  },
  {
    slug: "apple-iphone-14-pro-256gb-uk-used",
    name: "iPhone 14 Pro 256GB",
    brand: "Apple",
    category: "phones",
    condition: "uk_used",
    summary: "Grade A UK used — battery health 90%+, unlocked and inspected.",
    description:
      "Sourced from UK networks, tested line by line in our Victoria Island workshop and sold with a 6-month Olyss warranty. Battery health, Face ID and every camera are verified before it reaches you, and the IMEI is provided at purchase.",
    price: 980_000,
    compareAtPrice: 1_080_000,
    stock: 4,
    warrantyMonths: 6,
    tags: ["iphones", "uk-used", "on-sale", "bestsellers"],
    keySpecs: [
      "6.1-inch ProMotion OLED, 120Hz",
      "A16 Bionic · 6GB RAM",
      "48MP main camera",
      "Battery health 91%",
    ],
    specs: [
      phoneDisplay("6.1-inch", "Super Retina XDR OLED", "120Hz ProMotion"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple A16 Bionic" },
          { label: "RAM", value: "6GB" },
          { label: "Storage", value: "256GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "48MP + 12MP ultrawide + 12MP telephoto" },
          { label: "Front", value: "12MP TrueDepth" },
          { label: "Video", value: "4K60 Cinematic mode" },
        ],
      },
      phoneBattery("3200mAh", "20W wired", "15W MagSafe"),
      phoneConnectivity("Nano-SIM + eSIM", "5G"),
    ],
    variants: [
      { storage: "256GB", ram: "6GB", colour: "Space Black", stock: 2 },
      { storage: "256GB", ram: "6GB", colour: "Deep Purple", stock: 2 },
    ],
    images: images("apple-iphone-14-pro-256gb-uk-used", [
      "iPhone 14 Pro in Space Black, front view",
      "iPhone 14 Pro back showing triple camera",
      "iPhone 14 Pro inspection card and accessories",
    ]),
    batteryHealth: 91,
    inspection: usedInspection(),
    networkLock: "Factory unlocked — works on all Nigerian networks",
    accountLock: "No iCloud lock — signed out and wipe-verified",
    palette: { body: "#3d3d45", accent: "#26262c" },
  },
  {
    slug: "apple-iphone-13-128gb-uk-used",
    name: "iPhone 13 128GB",
    brand: "Apple",
    category: "phones",
    condition: "uk_used",
    summary: "The value king — grade A UK used with 90%+ battery health.",
    description:
      "Still one of the smartest iPhones you can buy in Nigeria. This UK used unit is grade A, network unlocked, battery health 90% or better and covered for six months by Olyss.",
    price: 620_000,
    stock: 7,
    warrantyMonths: 6,
    tags: ["iphones", "uk-used", "bestsellers", "budget"],
    keySpecs: [
      "6.1-inch Super Retina XDR",
      "A15 Bionic · 4GB RAM",
      "Dual 12MP camera system",
      "Battery health 90%+",
    ],
    specs: [
      phoneDisplay("6.1-inch", "Super Retina XDR OLED", "60Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple A15 Bionic" },
          { label: "RAM", value: "4GB" },
          { label: "Storage", value: "128GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "12MP wide + 12MP ultrawide" },
          { label: "Front", value: "12MP TrueDepth" },
          { label: "Video", value: "4K60 Dolby Vision" },
        ],
      },
      phoneBattery("3240mAh", "20W wired", "15W MagSafe"),
      phoneConnectivity("Nano-SIM + eSIM", "5G"),
    ],
    variants: [
      { storage: "128GB", ram: "4GB", colour: "Midnight", stock: 3 },
      { storage: "128GB", ram: "4GB", colour: "Starlight", stock: 2 },
      { storage: "128GB", ram: "4GB", colour: "Blue", stock: 2 },
    ],
    images: images("apple-iphone-13-128gb-uk-used", [
      "iPhone 13 in Midnight, front view",
      "iPhone 13 diagonal dual camera back",
      "iPhone 13 with inspection report",
    ]),
    batteryHealth: 92,
    inspection: usedInspection(),
    networkLock: "Factory unlocked — all networks supported",
    accountLock: "No iCloud lock — signed out and wipe-verified",
    palette: { body: "#1c1f2a", accent: "#0f1118" },
  },
  {
    slug: "apple-iphone-12-128gb-refurbished",
    name: "iPhone 12 128GB",
    brand: "Apple",
    category: "phones",
    condition: "refurbished",
    summary: "Professionally refurbished, new battery fitted, 6-month warranty.",
    description:
      "Fully stripped, cleaned and rebuilt by our technicians with a brand new battery fitted. Cosmetically grade A− with a fresh screen protector applied. Six months of Olyss warranty included.",
    price: 430_000,
    compareAtPrice: 475_000,
    stock: 5,
    warrantyMonths: 6,
    tags: ["iphones", "refurbished", "on-sale", "budget"],
    keySpecs: [
      "6.1-inch Super Retina XDR",
      "A14 Bionic · 4GB RAM",
      "New battery fitted",
      "12-month cycle count under 100",
    ],
    specs: [
      phoneDisplay("6.1-inch", "Super Retina XDR OLED", "60Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple A14 Bionic" },
          { label: "RAM", value: "4GB" },
          { label: "Storage", value: "128GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "12MP wide + 12MP ultrawide" },
          { label: "Front", value: "12MP TrueDepth" },
        ],
      },
      phoneBattery("2815mAh (new cell)", "20W wired", "15W MagSafe"),
      phoneConnectivity("Nano-SIM + eSIM", "5G"),
    ],
    variants: [
      { storage: "128GB", ram: "4GB", colour: "White", stock: 3 },
      { storage: "128GB", ram: "4GB", colour: "Green", stock: 2 },
    ],
    images: images("apple-iphone-12-128gb-refurbished", [
      "Refurbished iPhone 12 in white, front view",
      "iPhone 12 green back panel",
      "iPhone 12 refurbishment kit and warranty card",
    ]),
    batteryHealth: 100,
    inspection: usedInspection(),
    networkLock: "Factory unlocked — all networks supported",
    accountLock: "No iCloud lock — signed out and wipe-verified",
    palette: { body: "#e8e9ea", accent: "#c9ccd0" },
  },
  {
    slug: "apple-iphone-14-128gb-open-box",
    name: "iPhone 14 128GB",
    brand: "Apple",
    category: "phones",
    condition: "open_box",
    summary: "Opened for inspection, never activated — full accessories.",
    description:
      "Sealed stock that was opened to verify contents and run diagnostics. Never activated, zero cycles, all accessories present and the original seal is replaced. Save on new-price peace of mind.",
    price: 820_000,
    compareAtPrice: 890_000,
    stock: 3,
    warrantyMonths: 12,
    tags: ["iphones", "open-box", "on-sale"],
    keySpecs: [
      "6.1-inch Super Retina XDR",
      "A15 Bionic · 4GB RAM",
      "0 charge cycles",
      "Full accessory set included",
    ],
    specs: [
      phoneDisplay("6.1-inch", "Super Retina XDR OLED", "60Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple A15 Bionic" },
          { label: "RAM", value: "4GB" },
          { label: "Storage", value: "128GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "12MP wide + 12MP ultrawide" },
          { label: "Front", value: "12MP TrueDepth" },
        ],
      },
      phoneBattery("3279mAh", "20W wired", "15W MagSafe"),
      phoneConnectivity("Nano-SIM + eSIM", "5G"),
    ],
    variants: [
      { storage: "128GB", ram: "4GB", colour: "Midnight", stock: 2 },
      { storage: "128GB", ram: "4GB", colour: "Purple", stock: 1 },
    ],
    images: images("apple-iphone-14-128gb-open-box", [
      "iPhone 14 open box unit, front view",
      "iPhone 14 purple back",
      "iPhone 14 open box packaging with accessories",
    ]),
    batteryHealth: 100,
    networkLock: "Factory unlocked — all networks supported",
    accountLock: "No iCloud lock",
    palette: { body: "#2b2b33", accent: "#17171d" },
  },
  {
    slug: "apple-iphone-se-2022-64gb-uk-used",
    name: "iPhone SE (2022) 64GB",
    brand: "Apple",
    category: "phones",
    condition: "uk_used",
    summary: "A15 power, Touch ID and the smallest price of entry to iOS.",
    description:
      "If you want iPhone reliability without the flagship bill, the 2022 SE is the honest answer. Grade A UK used, Touch ID tested, battery health 89%+ and unlocked for every network.",
    price: 310_000,
    stock: 6,
    warrantyMonths: 6,
    tags: ["iphones", "uk-used", "budget", "bestsellers"],
    keySpecs: [
      "4.7-inch Retina HD",
      "A15 Bionic · 4GB RAM",
      "Touch ID home button",
      "Battery health 89%+",
    ],
    specs: [
      phoneDisplay("4.7-inch", "Retina HD LCD", "60Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple A15 Bionic" },
          { label: "RAM", value: "4GB" },
          { label: "Storage", value: "64GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "12MP wide" },
          { label: "Front", value: "7MP" },
        ],
      },
      phoneBattery("2018mAh", "20W wired", "7.5W Qi"),
      phoneConnectivity("Nano-SIM + eSIM", "5G"),
    ],
    variants: [
      { storage: "64GB", ram: "4GB", colour: "Midnight", stock: 3 },
      { storage: "64GB", ram: "4GB", colour: "Starlight", stock: 3 },
    ],
    images: images("apple-iphone-se-2022-64gb-uk-used", [
      "iPhone SE 2022 in midnight with Touch ID",
      "iPhone SE single camera back",
      "iPhone SE with inspection report",
    ]),
    batteryHealth: 89,
    inspection: usedInspection(),
    networkLock: "Factory unlocked — all networks supported",
    accountLock: "No iCloud lock — signed out and wipe-verified",
    palette: { body: "#23252c", accent: "#131419" },
  },
  {
    slug: "samsung-galaxy-s24-ultra",
    name: "Samsung Galaxy S24 Ultra",
    brand: "Samsung",
    category: "phones",
    condition: "new",
    summary: "200MP camera, built-in S Pen and Galaxy AI.",
    description:
      "The S24 Ultra is Samsung's everything phone: a 200MP main camera, a 5x periscope telephoto, the S Pen tucked into the frame and Galaxy AI on board. Sealed, dual-SIM and covered for 12 months.",
    price: 1_620_000,
    compareAtPrice: 1_720_000,
    stock: 5,
    warrantyMonths: 12,
    tags: ["featured", "on-sale", "flagship", "samsung"],
    keySpecs: [
      "6.8-inch QHD+ AMOLED, 120Hz",
      "Snapdragon 8 Gen 3 · 12GB RAM",
      "200MP main + 50MP 5x periscope",
      "Built-in S Pen",
    ],
    specs: [
      phoneDisplay("6.8-inch", "Dynamic AMOLED 2X QHD+", "120Hz adaptive"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Snapdragon 8 Gen 3 for Galaxy" },
          { label: "RAM", value: "12GB" },
          { label: "Storage", value: "256GB / 512GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "200MP + 12MP ultrawide + 50MP 5x + 10MP 3x" },
          { label: "Front", value: "12MP" },
          { label: "Video", value: "8K30, 4K120" },
        ],
      },
      phoneBattery("5000mAh", "45W wired", "15W + 4.5W reverse"),
      phoneConnectivity("Dual Nano-SIM + eSIM", "5G"),
    ],
    variants: [
      { storage: "256GB", ram: "12GB", colour: "Titanium Gray", stock: 2 },
      { storage: "256GB", ram: "12GB", colour: "Titanium Violet", stock: 2 },
      { storage: "512GB", ram: "12GB", colour: "Titanium Black", price: 1_850_000, stock: 1 },
    ],
    images: images("samsung-galaxy-s24-ultra", [
      "Galaxy S24 Ultra in Titanium Gray, front view",
      "Galaxy S24 Ultra quad camera back",
      "Galaxy S24 Ultra with S Pen and box",
    ]),
    featured: true,
    palette: { body: "#8b8f94", accent: "#63676c" },
  },
  {
    slug: "samsung-galaxy-s23-256gb-uk-used",
    name: "Samsung Galaxy S23 256GB",
    brand: "Samsung",
    category: "phones",
    condition: "uk_used",
    summary: "Compact flagship, 50MP camera, grade A UK used.",
    description:
      "Small enough to use one-handed, powerful enough to last years. This grade A unit has no display defects, a healthy battery and is unlocked for all networks with six months of warranty.",
    price: 780_000,
    stock: 4,
    warrantyMonths: 6,
    tags: ["samsung", "uk-used", "bestsellers"],
    keySpecs: [
      "6.1-inch FHD+ AMOLED, 120Hz",
      "Snapdragon 8 Gen 2 · 8GB RAM",
      "50MP main camera",
      "Battery health 90%+",
    ],
    specs: [
      phoneDisplay("6.1-inch", "Dynamic AMOLED 2X FHD+", "120Hz adaptive"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Snapdragon 8 Gen 2" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "256GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "50MP + 12MP ultrawide + 10MP 3x telephoto" },
          { label: "Front", value: "12MP" },
        ],
      },
      phoneBattery("3900mAh", "25W wired", "15W + reverse"),
      phoneConnectivity("Dual Nano-SIM", "5G"),
    ],
    variants: [
      { storage: "256GB", ram: "8GB", colour: "Phantom Black", stock: 2 },
      { storage: "256GB", ram: "8GB", colour: "Cream", stock: 2 },
    ],
    images: images("samsung-galaxy-s23-256gb-uk-used", [
      "Galaxy S23 in Phantom Black, front view",
      "Galaxy S23 triple camera back",
      "Galaxy S23 with inspection report",
    ]),
    batteryHealth: 90,
    inspection: usedInspection(),
    networkLock: "Factory unlocked — all networks supported",
    accountLock: "No Google lock — factory reset and verified",
    palette: { body: "#26262b", accent: "#141417" },
  },
  {
    slug: "samsung-galaxy-a55",
    name: "Samsung Galaxy A55 5G",
    brand: "Samsung",
    category: "phones",
    condition: "new",
    summary: "Metal frame, OIS camera and four generations of updates.",
    description:
      "The A55 is the sensible mid-ranger: a bright 120Hz Super AMOLED, optical image stabilisation on the main camera and a metal frame that feels far more expensive than it is.",
    price: 520_000,
    compareAtPrice: 560_000,
    stock: 8,
    warrantyMonths: 12,
    tags: ["samsung", "on-sale", "budget", "bestsellers"],
    keySpecs: [
      "6.6-inch Super AMOLED, 120Hz",
      "Exynos 1480 · 8GB RAM",
      "50MP OIS main camera",
      "5000mAh · 25W charging",
    ],
    specs: [
      phoneDisplay("6.6-inch", "Super AMOLED FHD+", "120Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Exynos 1480" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "256GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "50MP OIS + 12MP ultrawide + 5MP macro" },
          { label: "Front", value: "32MP" },
        ],
      },
      phoneBattery("5000mAh", "25W wired"),
      phoneConnectivity("Dual Nano-SIM + eSIM", "5G"),
    ],
    variants: [
      { storage: "256GB", ram: "8GB", colour: "Awesome Navy", stock: 4 },
      { storage: "256GB", ram: "8GB", colour: "Awesome Lilac", stock: 4 },
    ],
    images: images("samsung-galaxy-a55", [
      "Galaxy A55 in Awesome Navy, front view",
      "Galaxy A55 metal frame back",
      "Galaxy A55 box contents",
    ]),
    palette: { body: "#2c3550", accent: "#1b2135" },
  },
  {
    slug: "samsung-galaxy-a15",
    name: "Samsung Galaxy A15",
    brand: "Samsung",
    category: "phones",
    condition: "new",
    summary: "Super AMOLED on a budget with a 5000mAh battery.",
    description:
      "One of the few phones under ₦300,000 with a proper Super AMOLED screen. Four years of security updates, a huge battery and Samsung's warranty — a safe first smartphone.",
    price: 265_000,
    stock: 12,
    warrantyMonths: 12,
    tags: ["samsung", "budget", "bestsellers", "under-300k"],
    keySpecs: [
      "6.5-inch Super AMOLED, 90Hz",
      "Helio G99 · 8GB RAM",
      "50MP main camera",
      "5000mAh battery",
    ],
    specs: [
      phoneDisplay("6.5-inch", "Super AMOLED FHD+", "90Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "MediaTek Helio G99" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "128GB + microSD" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "50MP + 5MP ultrawide + 2MP macro" },
          { label: "Front", value: "13MP" },
        ],
      },
      phoneBattery("5000mAh", "25W wired"),
      phoneConnectivity("Dual Nano-SIM", "4G"),
    ],
    variants: [
      { storage: "128GB", ram: "8GB", colour: "Blue Black", stock: 6 },
      { storage: "128GB", ram: "8GB", colour: "Yellow", stock: 6 },
    ],
    images: images("samsung-galaxy-a15", [
      "Galaxy A15 in Blue Black, front view",
      "Galaxy A15 triple camera back",
      "Galaxy A15 box contents",
    ]),
    palette: { body: "#1f2733", accent: "#121721" },
  },
  {
    slug: "google-pixel-8-pro",
    name: "Google Pixel 8 Pro",
    brand: "Google",
    category: "phones",
    condition: "new",
    summary: "The best camera software in any phone, with seven years of updates.",
    description:
      "Pixel 8 Pro takes the cleanest photos in any light thanks to Google's computational photography, and Google commits to seven years of OS and security updates. Sealed and warranted for 12 months.",
    price: 1_050_000,
    stock: 3,
    warrantyMonths: 12,
    tags: ["featured", "just-dropped", "photos"],
    keySpecs: [
      "6.7-inch Super Actua LTPO, 120Hz",
      "Google Tensor G3 · 12GB RAM",
      "50MP main + 48MP ultrawide + 48MP 5x",
      "Seven years of updates",
    ],
    specs: [
      phoneDisplay("6.7-inch", "Super Actua LTPO OLED", "120Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Google Tensor G3" },
          { label: "RAM", value: "12GB" },
          { label: "Storage", value: "256GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "50MP + 48MP ultrawide + 48MP 5x telephoto" },
          { label: "Front", value: "10.5MP" },
          { label: "Video", value: "4K60, 10-bit HDR" },
        ],
      },
      phoneBattery("5050mAh", "30W wired", "23W Pixel Stand"),
      phoneConnectivity("Nano-SIM + eSIM", "5G"),
    ],
    variants: [
      { storage: "256GB", ram: "12GB", colour: "Obsidian", stock: 2 },
      { storage: "256GB", ram: "12GB", colour: "Bay", stock: 1 },
    ],
    images: images("google-pixel-8-pro", [
      "Pixel 8 Pro in Obsidian, front view",
      "Pixel 8 Pro camera bar back",
      "Pixel 8 Pro box contents",
    ]),
    featured: true,
    justDropped: true,
    palette: { body: "#2f3238", accent: "#1b1d22" },
  },
  {
    slug: "google-pixel-7a-128gb-uk-used",
    name: "Google Pixel 7a 128GB",
    brand: "Google",
    category: "phones",
    condition: "uk_used",
    summary: "Flagship-grade photos for mid-range money.",
    description:
      "The Pixel 7a takes photos that embarrass phones twice its price. This grade A UK used unit is unlocked, battery health 90%+ and covered for six months.",
    price: 470_000,
    stock: 5,
    warrantyMonths: 6,
    tags: ["uk-used", "photos", "budget", "bestsellers"],
    keySpecs: [
      "6.1-inch OLED, 90Hz",
      "Google Tensor G2 · 8GB RAM",
      "64MP main camera",
      "Battery health 90%+",
    ],
    specs: [
      phoneDisplay("6.1-inch", "OLED FHD+", "90Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Google Tensor G2" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "128GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "64MP main + 13MP ultrawide" },
          { label: "Front", value: "13MP" },
        ],
      },
      phoneBattery("4385mAh", "18W wired", "7.5W Pixel Stand"),
      phoneConnectivity("Nano-SIM + eSIM", "5G"),
    ],
    variants: [
      { storage: "128GB", ram: "8GB", colour: "Charcoal", stock: 3 },
      { storage: "128GB", ram: "8GB", colour: "Snow", stock: 2 },
    ],
    images: images("google-pixel-7a-128gb-uk-used", [
      "Pixel 7a in Charcoal, front view",
      "Pixel 7a camera bar back",
      "Pixel 7a with inspection report",
    ]),
    batteryHealth: 91,
    inspection: usedInspection(),
    networkLock: "Factory unlocked — all networks supported",
    accountLock: "No Google lock — factory reset and verified",
    palette: { body: "#3a3d43", accent: "#242629" },
  },
  {
    slug: "xiaomi-redmi-note-13-pro",
    name: "Xiaomi Redmi Note 13 Pro",
    brand: "Xiaomi",
    category: "phones",
    condition: "new",
    summary: "200MP camera and 67W turbo charging under ₦400,000.",
    description:
      "The Note 13 Pro keeps cropping up in our bestseller list for a reason: a 200MP sensor, a sharp 1.5K AMOLED and 67W charging that fills the battery while you shower.",
    price: 395_000,
    compareAtPrice: 425_000,
    stock: 10,
    warrantyMonths: 12,
    tags: ["on-sale", "budget", "bestsellers", "under-400k"],
    keySpecs: [
      "6.67-inch AMOLED 1.5K, 120Hz",
      "Snapdragon 7s Gen 2 · 8GB RAM",
      "200MP main camera",
      "67W turbo charging",
    ],
    specs: [
      phoneDisplay("6.67-inch", "AMOLED 1.5K", "120Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Snapdragon 7s Gen 2" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "256GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "200MP + 8MP ultrawide + 2MP macro" },
          { label: "Front", value: "16MP" },
        ],
      },
      phoneBattery("5100mAh", "67W wired"),
      phoneConnectivity("Dual Nano-SIM", "5G"),
    ],
    variants: [
      { storage: "256GB", ram: "8GB", colour: "Midnight Black", stock: 5 },
      { storage: "256GB", ram: "8GB", colour: "Aurora Purple", stock: 5 },
    ],
    images: images("xiaomi-redmi-note-13-pro", [
      "Redmi Note 13 Pro in Midnight Black, front view",
      "Redmi Note 13 Pro camera island back",
      "Redmi Note 13 Pro box with 67W charger",
    ]),
    palette: { body: "#22242b", accent: "#131419" },
  },
  {
    slug: "xiaomi-poco-x6-pro",
    name: "Xiaomi Poco X6 Pro",
    brand: "Xiaomi",
    category: "phones",
    condition: "new",
    summary: "Dimensity 8300-Ultra — the performance pick under ₦500,000.",
    description:
      "If gaming is the priority, the Poco X6 Pro is hard to argue with: a Dimensity 8300-Ultra, a 120Hz AMOLED and a 5000mAh cell with 67W charging.",
    price: 480_000,
    stock: 7,
    warrantyMonths: 12,
    tags: ["gaming", "budget", "bestsellers"],
    keySpecs: [
      "6.67-inch AMOLED, 120Hz",
      "Dimensity 8300-Ultra · 12GB RAM",
      "64MP OIS main camera",
      "67W turbo charging",
    ],
    specs: [
      phoneDisplay("6.67-inch", "AMOLED 1.5K", "120Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "MediaTek Dimensity 8300-Ultra" },
          { label: "RAM", value: "12GB" },
          { label: "Storage", value: "256GB / 512GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "64MP OIS + 8MP ultrawide + 2MP macro" },
          { label: "Front", value: "16MP" },
        ],
      },
      phoneBattery("5000mAh", "67W wired"),
      phoneConnectivity("Dual Nano-SIM", "5G"),
    ],
    variants: [
      { storage: "256GB", ram: "12GB", colour: "Black", stock: 4 },
      { storage: "512GB", ram: "12GB", colour: "Green", price: 545_000, stock: 3 },
    ],
    images: images("xiaomi-poco-x6-pro", [
      "Poco X6 Pro in black, front view",
      "Poco X6 Pro camera layout back",
      "Poco X6 Pro box contents",
    ]),
    palette: { body: "#1b1c1f", accent: "#0e0f11" },
  },
  {
    slug: "tecno-camon-30",
    name: "Tecno Camon 30",
    brand: "Tecno",
    category: "phones",
    condition: "new",
    summary: "50MP portrait-tuned camera and a big, bright AMOLED.",
    description:
      "The Camon 30 is built around the camera: a 50MP sensor with a large sensor size, natural skin tones and a 120Hz AMOLED to review them on. Dual-SIM with 4G on both slots.",
    price: 340_000,
    compareAtPrice: 365_000,
    stock: 9,
    warrantyMonths: 12,
    tags: ["on-sale", "budget", "photos", "bestsellers"],
    keySpecs: [
      "6.78-inch AMOLED, 120Hz",
      "Helio G99 Ultimate · 8GB RAM",
      "50MP main camera",
      "5000mAh · 70W charging",
    ],
    specs: [
      phoneDisplay("6.78-inch", "AMOLED FHD+", "120Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "MediaTek Helio G99 Ultimate" },
          { label: "RAM", value: "8GB (+8GB virtual)" },
          { label: "Storage", value: "256GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "50MP + 2MP depth + QVGA" },
          { label: "Front", value: "50MP autofocus" },
        ],
      },
      phoneBattery("5000mAh", "70W wired"),
      phoneConnectivity("Dual Nano-SIM", "4G"),
    ],
    variants: [
      { storage: "256GB", ram: "8GB", colour: "Jade Black", stock: 5 },
      { storage: "256GB", ram: "8GB", colour: "LOCE White", stock: 4 },
    ],
    images: images("tecno-camon-30", [
      "Tecno Camon 30 in Jade Black, front view",
      "Tecno Camon 30 circular camera island",
      "Tecno Camon 30 box contents",
    ]),
    palette: { body: "#1e2622", accent: "#111714" },
  },
  {
    slug: "tecno-spark-20",
    name: "Tecno Spark 20",
    brand: "Tecno",
    category: "phones",
    condition: "new",
    summary: "Big screen, big battery, small bill — a reliable first phone.",
    description:
      "The Spark 20 is the phone we recommend most to first-time smartphone buyers: a large HD+ display, a 5000mAh battery that lasts two days of light use and a price that leaves room in the budget.",
    price: 195_000,
    stock: 14,
    warrantyMonths: 12,
    tags: ["budget", "bestsellers", "under-300k"],
    keySpecs: [
      "6.6-inch HD+ display, 90Hz",
      "Helio G85 · 8GB RAM",
      "50MP main camera",
      "5000mAh battery",
    ],
    specs: [
      phoneDisplay("6.6-inch", "HD+ IPS LCD", "90Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "MediaTek Helio G85" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "256GB + microSD" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "50MP + AI lens" },
          { label: "Front", value: "8MP" },
        ],
      },
      phoneBattery("5000mAh", "18W wired"),
      phoneConnectivity("Dual Nano-SIM", "4G"),
    ],
    variants: [
      { storage: "256GB", ram: "8GB", colour: "Gravity Black", stock: 7 },
      { storage: "256GB", ram: "8GB", colour: "Cyber White", stock: 7 },
    ],
    images: images("tecno-spark-20", [
      "Tecno Spark 20 in Gravity Black, front view",
      "Tecno Spark 20 dual camera back",
      "Tecno Spark 20 box contents",
    ]),
    palette: { body: "#242629", accent: "#141517" },
  },
  {
    slug: "infinix-note-40-pro",
    name: "Infinix Note 40 Pro",
    brand: "Infinix",
    category: "phones",
    condition: "new",
    summary: "108MP OIS camera with a curved AMOLED display.",
    description:
      "The Note 40 Pro looks and feels like a far pricier phone: a curved AMOLED, 108MP main camera with OIS, and 70W charging that gets you from flat to half full in minutes.",
    price: 325_000,
    compareAtPrice: 350_000,
    stock: 8,
    warrantyMonths: 12,
    tags: ["on-sale", "budget", "bestsellers", "under-400k"],
    keySpecs: [
      "6.78-inch curved AMOLED, 120Hz",
      "Helio G99 Ultimate · 8GB RAM",
      "108MP OIS main camera",
      "70W + 20W wireless charging",
    ],
    specs: [
      phoneDisplay("6.78-inch", "Curved AMOLED FHD+", "120Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "MediaTek Helio G99 Ultimate" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "256GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "108MP OIS + 2MP macro + 2MP depth" },
          { label: "Front", value: "32MP" },
        ],
      },
      phoneBattery("5000mAh", "70W wired", "20W wireless"),
      phoneConnectivity("Dual Nano-SIM", "4G"),
    ],
    variants: [
      { storage: "256GB", ram: "8GB", colour: "Titan Gold", stock: 4 },
      { storage: "256GB", ram: "8GB", colour: "Obsidian Black", stock: 4 },
    ],
    images: images("infinix-note-40-pro", [
      "Infinix Note 40 Pro curved display, front view",
      "Infinix Note 40 Pro camera module back",
      "Infinix Note 40 Pro box contents",
    ]),
    palette: { body: "#3a3222", accent: "#241e13" },
  },
  {
    slug: "infinix-hot-40i",
    name: "Infinix Hot 40i",
    brand: "Infinix",
    category: "phones",
    condition: "new",
    summary: "90Hz display and 128GB storage under ₦200,000.",
    description:
      "A straightforward, no-drama smartphone: 90Hz screen, plenty of storage, a 5000mAh battery and a price that fits a student budget without feeling cheap.",
    price: 175_000,
    stock: 15,
    warrantyMonths: 12,
    tags: ["budget", "bestsellers", "under-300k"],
    keySpecs: [
      "6.6-inch HD+ display, 90Hz",
      "Helio G88 · 8GB RAM",
      "50MP main camera",
      "5000mAh battery",
    ],
    specs: [
      phoneDisplay("6.6-inch", "HD+ IPS LCD", "90Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "MediaTek Helio G88" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "128GB + microSD" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "50MP + AI lens" },
          { label: "Front", value: "8MP" },
        ],
      },
      phoneBattery("5000mAh", "18W wired"),
      phoneConnectivity("Dual Nano-SIM", "4G"),
    ],
    variants: [
      { storage: "128GB", ram: "8GB", colour: "Starlit Black", stock: 8 },
      { storage: "128GB", ram: "8GB", colour: "Horizon Gold", stock: 7 },
    ],
    images: images("infinix-hot-40i", [
      "Infinix Hot 40i in Starlit Black, front view",
      "Infinix Hot 40i camera back",
      "Infinix Hot 40i box contents",
    ]),
    palette: { body: "#1f2124", accent: "#121316" },
  },
  {
    slug: "itel-s24",
    name: "itel S24",
    brand: "Itel",
    category: "phones",
    condition: "new",
    summary: "108MP camera and a huge screen for the tightest budgets.",
    description:
      "The S24 proves a low budget does not have to mean a bad camera. 108MP, a 6.6-inch 90Hz screen and a 5000mAh battery — all well under ₦150,000.",
    price: 135_000,
    stock: 18,
    warrantyMonths: 12,
    tags: ["budget", "bestsellers", "under-300k"],
    keySpecs: [
      "6.6-inch HD+ display, 90Hz",
      "Unisoc T606 · 8GB RAM",
      "108MP main camera",
      "5000mAh battery",
    ],
    specs: [
      phoneDisplay("6.6-inch", "HD+ IPS LCD", "90Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Unisoc T606" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "128GB + microSD" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "108MP + AI lens" },
          { label: "Front", value: "8MP" },
        ],
      },
      phoneBattery("5000mAh", "10W wired"),
      phoneConnectivity("Dual Nano-SIM", "4G"),
    ],
    variants: [
      { storage: "128GB", ram: "8GB", colour: "Sapphire Blue", stock: 9 },
      { storage: "128GB", ram: "8GB", colour: "Lake Blue", stock: 9 },
    ],
    images: images("itel-s24", [
      "Itel S24 in Sapphire Blue, front view",
      "Itel S24 camera back",
      "Itel S24 box contents",
    ]),
    palette: { body: "#1d3350", accent: "#122034" },
  },
  {
    slug: "itel-a70",
    name: "itel A70",
    brand: "Itel",
    category: "phones",
    condition: "new",
    summary: "The cheapest honest smartphone in the store.",
    description:
      "For calls, WhatsApp, school portals and YouTube, the A70 does the job and does it for days on one charge. Android (Go edition), 128GB storage and a two-year warranty on the battery.",
    price: 118_000,
    stock: 20,
    warrantyMonths: 12,
    tags: ["budget", "bestsellers", "under-300k", "feature-adjacent"],
    keySpecs: [
      "6.6-inch HD+ display",
      "Unisoc T603 · 4GB RAM",
      "8MP main camera",
      "5000mAh battery",
    ],
    specs: [
      phoneDisplay("6.6-inch", "HD+ IPS LCD", "60Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Unisoc T603" },
          { label: "RAM", value: "4GB" },
          { label: "Storage", value: "128GB + microSD" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "8MP AI camera" },
          { label: "Front", value: "5MP" },
        ],
      },
      phoneBattery("5000mAh", "10W wired"),
      phoneConnectivity("Dual Nano-SIM", "4G"),
    ],
    variants: [
      { storage: "128GB", ram: "4GB", colour: "Azure Blue", stock: 10 },
      { storage: "128GB", ram: "4GB", colour: "Mint Green", stock: 10 },
    ],
    images: images("itel-a70", [
      "Itel A70 in Azure Blue, front view",
      "Itel A70 single camera back",
      "Itel A70 box contents",
    ]),
    palette: { body: "#2a4f74", accent: "#1a3350" },
  },
  {
    slug: "oppo-reno-11",
    name: "Oppo Reno 11",
    brand: "Oppo",
    category: "phones",
    condition: "new",
    summary: "Portrait-tuned 50MP telephoto in an impossibly thin body.",
    description:
      "The Reno 11 is the phone for people who care about portraits: a dedicated 32MP telephoto with 2x optical reach, a slim 7.6mm body and 67W SuperVOOC charging.",
    price: 560_000,
    stock: 5,
    warrantyMonths: 12,
    tags: ["photos", "just-dropped"],
    keySpecs: [
      "6.7-inch AMOLED, 120Hz",
      "Dimensity 7050 · 8GB RAM",
      "50MP main + 32MP telephoto",
      "67W SuperVOOC charging",
    ],
    specs: [
      phoneDisplay("6.7-inch", "AMOLED FHD+", "120Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "MediaTek Dimensity 7050" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "256GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "50MP + 32MP 2x telephoto + 8MP ultrawide" },
          { label: "Front", value: "32MP" },
        ],
      },
      phoneBattery("5000mAh", "67W wired"),
      phoneConnectivity("Dual Nano-SIM", "5G"),
    ],
    variants: [
      { storage: "256GB", ram: "8GB", colour: "Rock Grey", stock: 3 },
      { storage: "256GB", ram: "8GB", colour: "Wave Green", stock: 2 },
    ],
    images: images("oppo-reno-11", [
      "Oppo Reno 11 in Rock Grey, front view",
      "Oppo Reno 11 camera island back",
      "Oppo Reno 11 box contents",
    ]),
    justDropped: true,
    palette: { body: "#4a4f55", accent: "#31353a" },
  },
  {
    slug: "realme-12-pro-plus",
    name: "Realme 12 Pro+",
    brand: "Realme",
    category: "phones",
    condition: "new",
    summary: "Periscope telephoto at a mid-range price.",
    description:
      "A 3x periscope telephoto under ₦550,000 is unusual — and it is the reason the 12 Pro+ earns its place. Add a leather-finish back, a 120Hz curved AMOLED and 67W charging.",
    price: 520_000,
    stock: 6,
    warrantyMonths: 12,
    tags: ["photos", "just-dropped"],
    keySpecs: [
      "6.7-inch curved AMOLED, 120Hz",
      "Snapdragon 7s Gen 2 · 8GB RAM",
      "50MP main + 64MP 3x periscope",
      "67W SuperVOOC",
    ],
    specs: [
      phoneDisplay("6.7-inch", "Curved AMOLED FHD+", "120Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Snapdragon 7s Gen 2" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "256GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "50MP + 64MP 3x periscope + 8MP ultrawide" },
          { label: "Front", value: "32MP" },
        ],
      },
      phoneBattery("5000mAh", "67W wired"),
      phoneConnectivity("Dual Nano-SIM", "5G"),
    ],
    variants: [
      { storage: "256GB", ram: "8GB", colour: "Submarine Blue", stock: 4 },
      { storage: "256GB", ram: "8GB", colour: "Explorer Grey", stock: 2 },
    ],
    images: images("realme-12-pro-plus", [
      "Realme 12 Pro+ in Submarine Blue, front view",
      "Realme 12 Pro+ periscope camera back",
      "Realme 12 Pro+ box contents",
    ]),
    justDropped: true,
    palette: { body: "#2c4a63", accent: "#1a2f42" },
  },
  {
    slug: "huawei-nova-12",
    name: "Huawei Nova 12",
    brand: "Huawei",
    category: "phones",
    condition: "new",
    summary: "60MP selfie camera and a stunning 120Hz OLED.",
    description:
      "Huawei's Nova 12 is the selfie specialist: a 60MP front camera with autofocus, a 120Hz OLED and 66W SuperCharge. Runs HarmonyOS with full Google-free app support.",
    price: 480_000,
    stock: 4,
    warrantyMonths: 12,
    tags: ["photos", "selfie"],
    keySpecs: [
      "6.7-inch OLED, 120Hz",
      "Snapdragon 778G-class · 8GB RAM",
      "50MP main + 60MP autofocus selfie",
      "66W SuperCharge",
    ],
    specs: [
      phoneDisplay("6.7-inch", "OLED FHD+", "120Hz"),
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Qualcomm Snapdragon 778G-class" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "256GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "50MP + 8MP ultrawide" },
          { label: "Front", value: "60MP autofocus" },
        ],
      },
      phoneBattery("4500mAh", "66W wired"),
      phoneConnectivity("Dual Nano-SIM", "4G"),
    ],
    variants: [
      { storage: "256GB", ram: "8GB", colour: "Star Black", stock: 2 },
      { storage: "256GB", ram: "8GB", colour: "Blue", stock: 2 },
    ],
    images: images("huawei-nova-12", [
      "Huawei Nova 12 in Star Black, front view",
      "Huawei Nova 12 camera back",
      "Huawei Nova 12 box contents",
    ]),
    palette: { body: "#1c1e24", accent: "#101116" },
  },
  {
    slug: "nokia-105-2023",
    name: "Nokia 105 (2023)",
    brand: "Nokia",
    category: "phones",
    condition: "new",
    summary: "Two SIMs, weeks of standby, and it still makes calls.",
    description:
      "The Nokia 105 is the phone that never lets you down: two SIM slots, a torch, a radio and up to a month of standby. Popular as a travel and backup handset.",
    price: 32_500,
    stock: 25,
    warrantyMonths: 6,
    tags: ["feature-phones", "budget", "bestsellers"],
    keySpecs: [
      "1.83-inch QQVGA display",
      "Dual SIM + microSD",
      "Up to 15 hours talk time",
      "FM radio and torch",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Screen size", value: "1.83-inch" },
          { label: "Resolution", value: "160 × 128 px" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Unisoc T107" },
          { label: "Storage", value: "4MB + microSD" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "1000mAh" },
          { label: "Charging", value: "Micro-USB" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "Dual Nano-SIM" },
          { label: "Network", value: "2G / 3G" },
          { label: "Extras", value: "FM radio, torch, 3.5mm jack" },
        ],
      },
    ],
    variants: [
      { colour: "Black", stock: 13 },
      { colour: "Blue", stock: 12 },
    ],
    images: images("nokia-105-2023", [
      "Nokia 105 feature phone, front view",
      "Nokia 105 back with speaker",
      "Nokia 105 box contents",
    ]),
    palette: { body: "#22262c", accent: "#13161a" },
  },

  /* ----------------------------- TABLETS ---------------------------- */
  {
    slug: "apple-ipad-pro-11-m4",
    name: "iPad Pro 11-inch (M4)",
    brand: "Apple",
    category: "tablets",
    condition: "new",
    summary: "Ultra Retina Tandem OLED and the M4 chip in 5.3mm.",
    description:
      "The 11-inch iPad Pro is almost impossibly thin and absurdly fast. The Tandem OLED display makes HDR content look real, and M4 handles video editing and 3D work without flinching.",
    price: 1_450_000,
    stock: 3,
    warrantyMonths: 12,
    tags: ["featured", "just-dropped", "tablets"],
    keySpecs: [
      "11-inch Ultra Retina OLED, 120Hz",
      "Apple M4 · 8GB RAM",
      "12MP Wide camera",
      "5.3mm thin · 444g",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Screen size", value: "11-inch" },
          { label: "Panel", value: "Ultra Retina Tandem OLED" },
          { label: "Refresh rate", value: "120Hz ProMotion" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple M4" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "256GB / 512GB / 1TB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "12MP Wide" },
          { label: "Front", value: "12MP Landscape TrueDepth" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "Up to 10 hours" },
          { label: "Charging", value: "USB-C" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "eSIM (cellular models)" },
          { label: "Network", value: "5G (cellular models)" },
          { label: "Wireless", value: "Wi-Fi 6E, Bluetooth 5.3" },
        ],
      },
    ],
    variants: [
      { storage: "256GB", ram: "8GB", colour: "Space Black", stock: 2 },
      { storage: "256GB", ram: "8GB", colour: "Silver", stock: 1 },
      { storage: "512GB", ram: "8GB", colour: "Space Black", price: 1_720_000, stock: 1 },
    ],
    images: images("apple-ipad-pro-11-m4", [
      "iPad Pro 11-inch in Space Black, front view",
      "iPad Pro thin aluminium back",
      "iPad Pro box contents with USB-C cable",
    ]),
    featured: true,
    justDropped: true,
    palette: { body: "#3a3a3e", accent: "#232326" },
  },
  {
    slug: "apple-ipad-air-11-m2",
    name: "iPad Air 11-inch (M2)",
    brand: "Apple",
    category: "tablets",
    condition: "new",
    summary: "M2 power, Liquid Retina colour and Apple Pencil Pro support.",
    description:
      "The iPad Air hits the sweet spot for most people: M2 performance, a bright Liquid Retina display, Landscape camera and support for Apple Pencil Pro — at a price that leaves budget for accessories.",
    price: 980_000,
    compareAtPrice: 1_040_000,
    stock: 5,
    warrantyMonths: 12,
    tags: ["tablets", "on-sale", "featured"],
    keySpecs: [
      "11-inch Liquid Retina, 60Hz",
      "Apple M2 · 8GB RAM",
      "12MP Landscape camera",
      "Apple Pencil Pro ready",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Screen size", value: "11-inch" },
          { label: "Panel", value: "Liquid Retina IPS" },
          { label: "Refresh rate", value: "60Hz" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple M2" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "128GB / 256GB / 512GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "12MP Wide" },
          { label: "Front", value: "12MP Landscape TrueDepth" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "Up to 10 hours" },
          { label: "Charging", value: "USB-C" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "eSIM (cellular models)" },
          { label: "Network", value: "5G (cellular models)" },
          { label: "Wireless", value: "Wi-Fi 6E, Bluetooth 5.3" },
        ],
      },
    ],
    variants: [
      { storage: "128GB", ram: "8GB", colour: "Blue", stock: 3 },
      { storage: "128GB", ram: "8GB", colour: "Starlight", stock: 2 },
    ],
    images: images("apple-ipad-air-11-m2", [
      "iPad Air 11-inch in blue, front view",
      "iPad Air colour-matched back",
      "iPad Air box contents",
    ]),
    palette: { body: "#7ba4cc", accent: "#5b86b0" },
  },
  {
    slug: "apple-ipad-10th-gen",
    name: "iPad (10th generation)",
    brand: "Apple",
    category: "tablets",
    condition: "new",
    summary: "All-screen design, A14 Bionic and USB-C — the family iPad.",
    description:
      "The 10th-gen iPad brought the all-screen design and USB-C to the entry model. It is the iPad we recommend for school, streaming and video calls, and it now sells at its best price yet.",
    price: 620_000,
    compareAtPrice: 680_000,
    stock: 7,
    warrantyMonths: 12,
    tags: ["tablets", "on-sale", "budget", "bestsellers"],
    keySpecs: [
      "10.9-inch Liquid Retina",
      "A14 Bionic · 4GB RAM",
      "12MP front camera (landscape)",
      "USB-C · Touch ID top button",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Screen size", value: "10.9-inch" },
          { label: "Panel", value: "Liquid Retina IPS" },
          { label: "Refresh rate", value: "60Hz" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple A14 Bionic" },
          { label: "RAM", value: "4GB" },
          { label: "Storage", value: "64GB / 256GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "12MP Wide" },
          { label: "Front", value: "12MP Landscape Ultra Wide" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "Up to 10 hours" },
          { label: "Charging", value: "USB-C" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "eSIM (cellular models)" },
          { label: "Network", value: "5G (cellular models)" },
          { label: "Wireless", value: "Wi-Fi 6, Bluetooth 5.2" },
        ],
      },
    ],
    variants: [
      { storage: "64GB", ram: "4GB", colour: "Silver", stock: 4 },
      { storage: "64GB", ram: "4GB", colour: "Blue", stock: 3 },
    ],
    images: images("apple-ipad-10th-gen", [
      "iPad 10th generation in blue, front view",
      "iPad 10th generation back",
      "iPad 10th generation box contents",
    ]),
    palette: { body: "#7ea6cd", accent: "#5d87b0" },
  },
  {
    slug: "apple-ipad-mini-6-64gb-uk-used",
    name: "iPad mini 6",
    brand: "Apple",
    category: "tablets",
    condition: "uk_used",
    summary: "The 8.3-inch tablet that fits one hand and a bag.",
    description:
      "Small tablets are rare, and the mini 6 is the best of them. Grade A UK used, battery health 94%, unlocked for cellular and covered for six months by Olyss.",
    price: 520_000,
    stock: 4,
    warrantyMonths: 6,
    tags: ["tablets", "uk-used", "portable"],
    keySpecs: [
      "8.3-inch Liquid Retina",
      "A15 Bionic · 4GB RAM",
      "12MP Wide camera",
      "Battery health 94%",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Screen size", value: "8.3-inch" },
          { label: "Panel", value: "Liquid Retina IPS" },
          { label: "Refresh rate", value: "60Hz" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple A15 Bionic" },
          { label: "RAM", value: "4GB" },
          { label: "Storage", value: "64GB" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "12MP Wide" },
          { label: "Front", value: "12MP Ultra Wide" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "Up to 10 hours" },
          { label: "Charging", value: "USB-C" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "Nano-SIM + eSIM" },
          { label: "Network", value: "5G" },
          { label: "Wireless", value: "Wi-Fi 6, Bluetooth 5.0" },
        ],
      },
    ],
    variants: [
      { storage: "64GB", ram: "4GB", colour: "Space Grey", stock: 2 },
      { storage: "64GB", ram: "4GB", colour: "Purple", stock: 2 },
    ],
    images: images("apple-ipad-mini-6-64gb-uk-used", [
      "iPad mini 6 in space grey, front view",
      "iPad mini 6 back panel",
      "iPad mini 6 with inspection report",
    ]),
    batteryHealth: 94,
    inspection: usedInspection(),
    networkLock: "Factory unlocked — all networks supported",
    accountLock: "No iCloud lock — signed out and wipe-verified",
    palette: { body: "#4b4b50", accent: "#313136" },
  },
  {
    slug: "samsung-galaxy-tab-s9-fe",
    name: "Samsung Galaxy Tab S9 FE",
    brand: "Samsung",
    category: "tablets",
    condition: "new",
    summary: "IP68 water resistance, S Pen included, 10.9-inch AMOLED.",
    description:
      "The Tab S9 FE ships with the S Pen in the box, carries an IP68 rating so a splash is not a disaster, and its 10.9-inch display is bright enough for outdoor notes.",
    price: 780_000,
    stock: 4,
    warrantyMonths: 12,
    tags: ["tablets", "just-dropped"],
    keySpecs: [
      "10.9-inch TFT, 90Hz",
      "Exynos 1380 · 8GB RAM",
      "S Pen in the box",
      "IP68 water resistance",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Screen size", value: "10.9-inch" },
          { label: "Panel", value: "TFT LCD" },
          { label: "Refresh rate", value: "90Hz" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Exynos 1380" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "128GB + microSD" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "8MP" },
          { label: "Front", value: "12MP ultrawide" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "8000mAh" },
          { label: "Charging", value: "45W USB-C" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "Nano-SIM + eSIM (5G model)" },
          { label: "Network", value: "5G" },
          { label: "Wireless", value: "Wi-Fi 6, Bluetooth 5.3" },
        ],
      },
    ],
    variants: [
      { storage: "128GB", ram: "8GB", colour: "Graphite", stock: 2 },
      { storage: "128GB", ram: "8GB", colour: "Mint", stock: 2 },
    ],
    images: images("samsung-galaxy-tab-s9-fe", [
      "Galaxy Tab S9 FE in graphite, front view",
      "Galaxy Tab S9 FE with S Pen",
      "Galaxy Tab S9 FE box contents",
    ]),
    justDropped: true,
    palette: { body: "#3d4046", accent: "#27292e" },
  },
  {
    slug: "samsung-galaxy-tab-a9",
    name: "Samsung Galaxy Tab A9",
    brand: "Samsung",
    category: "tablets",
    condition: "new",
    summary: "A dependable 8.7-inch tablet for kids and commute streaming.",
    description:
      "The Tab A9 is the sensible budget tablet: an 8.7-inch screen, quad speakers with Dolby Atmos, and Samsung's promise of long software support at a very gentle price.",
    price: 335_000,
    stock: 9,
    warrantyMonths: 12,
    tags: ["tablets", "budget", "bestsellers", "under-400k"],
    keySpecs: [
      "8.7-inch TFT, 90Hz",
      "Helio G99 · 8GB RAM",
      "Quad speakers with Dolby Atmos",
      "5100mAh battery",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Screen size", value: "8.7-inch" },
          { label: "Panel", value: "TFT LCD" },
          { label: "Refresh rate", value: "90Hz" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "MediaTek Helio G99" },
          { label: "RAM", value: "8GB" },
          { label: "Storage", value: "64GB + microSD" },
        ],
      },
      {
        group: "Camera",
        items: [
          { label: "Rear", value: "8MP" },
          { label: "Front", value: "2MP" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "5100mAh" },
          { label: "Charging", value: "15W USB-C" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "Nano-SIM (LTE model)" },
          { label: "Network", value: "4G" },
          { label: "Wireless", value: "Wi-Fi 5, Bluetooth 5.3" },
        ],
      },
    ],
    variants: [
      { storage: "64GB", ram: "8GB", colour: "Graphite", stock: 5 },
      { storage: "64GB", ram: "8GB", colour: "Silver", stock: 4 },
    ],
    images: images("samsung-galaxy-tab-a9", [
      "Galaxy Tab A9 in graphite, front view",
      "Galaxy Tab A9 back panel",
      "Galaxy Tab A9 box contents",
    ]),
    palette: { body: "#3a3d42", accent: "#25272b" },
  },

  /* --------------------------- SMARTWATCHES ------------------------- */
  {
    slug: "apple-watch-series-10-46mm",
    name: "Apple Watch Series 10 (46mm)",
    brand: "Apple",
    category: "smartwatches",
    condition: "new",
    summary: "The biggest, fastest-display Apple Watch yet.",
    description:
      "Series 10 stretches the display to the edges, charges to 80% in about 30 minutes and adds sleep apnea notifications. Available in aluminium with a Sport Band, or polished titanium.",
    price: 780_000,
    stock: 5,
    warrantyMonths: 12,
    tags: ["featured", "just-dropped", "smartwatches"],
    keySpecs: [
      "46mm Always-On Retina, 2000 nits",
      "S10 SiP · 64GB storage",
      "Fast charge — 80% in 30 min",
      "Sleep apnea notifications",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Case size", value: "46mm" },
          { label: "Panel", value: "LTPO3 Always-On OLED" },
          { label: "Brightness", value: "Up to 2000 nits" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple S10 SiP" },
          { label: "Storage", value: "64GB" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "Up to 18 hours (36 in low power)" },
          { label: "Charging", value: "80% in about 30 minutes" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "eSIM (cellular models)" },
          { label: "Network", value: "LTE" },
          { label: "Wireless", value: "Wi-Fi, Bluetooth 5.3, UWB, NFC" },
          { label: "Water resistance", value: "WR50 · EN13319 dive" },
        ],
      },
    ],
    variants: [
      { storage: "64GB", ram: "—", colour: "Jet Black", stock: 3 },
      { storage: "64GB", ram: "—", colour: "Rose Gold", stock: 2 },
    ],
    images: images("apple-watch-series-10-46mm", [
      "Apple Watch Series 10 46mm in jet black",
      "Apple Watch Series 10 back with sensors",
      "Apple Watch Series 10 box with Sport Band",
    ]),
    featured: true,
    justDropped: true,
    palette: { body: "#1a1a1d", accent: "#0d0d0f" },
  },
  {
    slug: "apple-watch-se-2-40mm-uk-used",
    name: "Apple Watch SE (2nd gen) 40mm",
    brand: "Apple",
    category: "smartwatches",
    condition: "uk_used",
    summary: "Core Apple Watch features at the friendliest price.",
    description:
      "The SE 2 keeps everything that matters — always-on notifications, crash detection, workout tracking and Find My — and drops the extras you may not miss. Grade A UK used with a clean sensor array.",
    price: 385_000,
    compareAtPrice: 420_000,
    stock: 4,
    warrantyMonths: 6,
    tags: ["smartwatches", "uk-used", "on-sale"],
    keySpecs: [
      "40mm Retina display",
      "S8 SiP · 32GB storage",
      "Crash detection and Fall Detection",
      "Workout and sleep tracking",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Case size", value: "40mm" },
          { label: "Panel", value: "LTPO OLED Retina" },
          { label: "Brightness", value: "Up to 1000 nits" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Apple S8 SiP" },
          { label: "Storage", value: "32GB" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "Up to 18 hours" },
          { label: "Charging", value: "Magnetic fast charger" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "eSIM (cellular models)" },
          { label: "Network", value: "LTE" },
          { label: "Wireless", value: "Wi-Fi, Bluetooth 5.3, NFC" },
          { label: "Water resistance", value: "WR50" },
        ],
      },
    ],
    variants: [
      { storage: "32GB", ram: "—", colour: "Midnight", stock: 2 },
      { storage: "32GB", ram: "—", colour: "Starlight", stock: 2 },
    ],
    images: images("apple-watch-se-2-40mm-uk-used", [
      "Apple Watch SE 2 40mm in midnight",
      "Apple Watch SE 2 back sensors",
      "Apple Watch SE 2 with band and charger",
    ]),
    inspection: [
      { label: "Screen — no scratches, touch responsive", status: "pass" },
      { label: "Crown and side button click cleanly", status: "pass" },
      { label: "Heart rate and SpO2 sensors reading", status: "pass" },
      { label: "Battery holds charge through a full day", status: "pass" },
      { label: "Band shows light wear", status: "note" },
    ],
    networkLock: "Unlocked — pairs with any carrier",
    accountLock: "Activation Lock removed and verified",
    palette: { body: "#26282e", accent: "#15161a" },
  },
  {
    slug: "samsung-galaxy-watch-7-44mm",
    name: "Samsung Galaxy Watch 7 (44mm)",
    brand: "Samsung",
    category: "smartwatches",
    condition: "new",
    summary: "Dual-band GPS and sleep coaching in a bright AMOLED.",
    description:
      "The Galaxy Watch 7 tracks runs with dual-band GPS accuracy, coaches your sleep, and runs Wear OS with Galaxy AI features. Works best with a Galaxy phone but pairs with any Android.",
    price: 420_000,
    stock: 5,
    warrantyMonths: 12,
    tags: ["smartwatches", "fitness", "bestsellers"],
    keySpecs: [
      "44mm Super AMOLED, 2000 nits",
      "Exynos W1000 · 32GB",
      "Dual-frequency GPS",
      "Sleep coaching and BioActive sensor",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Case size", value: "44mm" },
          { label: "Panel", value: "Super AMOLED" },
          { label: "Brightness", value: "Up to 2000 nits" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Exynos W1000" },
          { label: "Storage", value: "32GB" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "425mAh — up to 30 hours" },
          { label: "Charging", value: "15W wireless" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "eSIM (LTE models)" },
          { label: "Network", value: "LTE" },
          { label: "Wireless", value: "Wi-Fi, Bluetooth 5.3, NFC" },
          { label: "Water resistance", value: "5ATM + IP68" },
        ],
      },
    ],
    variants: [
      { storage: "32GB", ram: "—", colour: "Green", stock: 3 },
      { storage: "32GB", ram: "—", colour: "Silver", stock: 2 },
    ],
    images: images("samsung-galaxy-watch-7-44mm", [
      "Galaxy Watch 7 44mm in green",
      "Galaxy Watch 7 back with BioActive sensor",
      "Galaxy Watch 7 box with strap",
    ]),
    palette: { body: "#4a5a48", accent: "#31402f" },
  },
  {
    slug: "garmin-venu-3",
    name: "Garmin Venu 3",
    brand: "Garmin",
    category: "smartwatches",
    condition: "new",
    summary: "Two-week battery, GPS tracks and a bright AMOLED.",
    description:
      "For people who actually train, the Venu 3 is the pick: up to 14 days of battery, multi-band GPS, nap detection, wheelchair mode andGarmin's class-leading workout library.",
    price: 980_000,
    stock: 2,
    warrantyMonths: 12,
    tags: ["smartwatches", "fitness", "just-dropped"],
    keySpecs: [
      "45mm AMOLED, always-on",
      "Up to 14 days battery",
      "Multi-band GPS",
      "Sleep coaching and nap detection",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Case size", value: "45mm" },
          { label: "Panel", value: "AMOLED, always-on" },
          { label: "Resolution", value: "454 × 454 px" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Garmin proprietary" },
          { label: "Storage", value: "32GB (music)" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "Up to 14 days smartwatch mode" },
          { label: "Charging", value: "Garmin proprietary cable" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "None — pairs by Bluetooth" },
          { label: "Network", value: "— " },
          { label: "Wireless", value: "Wi-Fi, Bluetooth, NFC, multi-band GPS" },
          { label: "Water resistance", value: "5ATM" },
        ],
      },
    ],
    variants: [
      { storage: "32GB", ram: "—", colour: "Black", stock: 1 },
      { storage: "32GB", ram: "—", colour: "Cream", stock: 1 },
    ],
    images: images("garmin-venu-3", [
      "Garmin Venu 3 in black, front view",
      "Garmin Venu 3 back with heart rate sensor",
      "Garmin Venu 3 box contents",
    ]),
    justDropped: true,
    palette: { body: "#2b2c30", accent: "#191a1d" },
  },
  {
    slug: "xiaomi-redmi-watch-5",
    name: "Xiaomi Redmi Watch 5",
    brand: "Xiaomi",
    category: "smartwatches",
    condition: "new",
    summary: "A huge AMOLED, 18-day battery and 150+ sport modes.",
    description:
      "The Redmi Watch 5 gives you a large bright AMOLED, built-in GNSS and over two weeks of battery for less than ₦100,000 — the easiest smartwatch recommendation we make.",
    price: 98_000,
    compareAtPrice: 115_000,
    stock: 14,
    warrantyMonths: 12,
    tags: ["smartwatches", "fitness", "budget", "on-sale", "bestsellers"],
    keySpecs: [
      "1.96-inch AMOLED, 600 nits",
      "Up to 18 days battery",
      "Built-in GNSS",
      "150+ sport modes",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Screen size", value: "1.96-inch" },
          { label: "Panel", value: "AMOLED" },
          { label: "Brightness", value: "600 nits" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Ambiq Apollo" },
          { label: "Storage", value: "—" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "Up to 18 days typical use" },
          { label: "Charging", value: "Magnetic pogo pin" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "None" },
          { label: "Network", value: "—" },
          { label: "Wireless", value: "Bluetooth 5.4, built-in GNSS" },
          { label: "Water resistance", value: "5ATM" },
        ],
      },
    ],
    variants: [
      { storage: "—", ram: "—", colour: "Black", stock: 7 },
      { storage: "—", ram: "—", colour: "Silver", stock: 7 },
    ],
    images: images("xiaomi-redmi-watch-5", [
      "Redmi Watch 5 with AMOLED display",
      "Redmi Watch 5 back with sensors",
      "Redmi Watch 5 box contents",
    ]),
    palette: { body: "#2e3035", accent: "#1b1c20" },
  },
  {
    slug: "oraimo-watch-5-pro",
    name: "Oraimo Watch 5 Pro",
    brand: "Oraimo",
    category: "smartwatches",
    condition: "new",
    summary: "Local favourite — Bluetooth calling and a week of battery.",
    description:
      "Oraimo's Watch 5 Pro makes and takes calls from your wrist, tracks sleep and workouts, and charges wirelessly. Easy to service locally and backed by a full 12-month warranty.",
    price: 72_000,
    compareAtPrice: 85_000,
    stock: 16,
    warrantyMonths: 12,
    tags: ["smartwatches", "fitness", "budget", "on-sale", "bestsellers"],
    keySpecs: [
      "1.43-inch AMOLED",
      "Bluetooth calling",
      "Up to 7 days battery",
      "100+ sport modes",
    ],
    specs: [
      {
        group: "Display",
        items: [
          { label: "Screen size", value: "1.43-inch" },
          { label: "Panel", value: "AMOLED" },
          { label: "Brightness", value: "600 nits" },
        ],
      },
      {
        group: "Performance",
        items: [
          { label: "Chipset", value: "Actions ATS3085" },
          { label: "Storage", value: "—" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "Up to 7 days typical use" },
          { label: "Charging", value: "Magnetic wireless" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "SIM", value: "None — Bluetooth call relay" },
          { label: "Network", value: "—" },
          { label: "Wireless", value: "Bluetooth 5.3" },
          { label: "Water resistance", value: "IP68" },
        ],
      },
    ],
    variants: [
      { storage: "—", ram: "—", colour: "Black", stock: 8 },
      { storage: "—", ram: "—", colour: "Silver", stock: 8 },
    ],
    images: images("oraimo-watch-5-pro", [
      "Oraimo Watch 5 Pro with AMOLED display",
      "Oraimo Watch 5 Pro back",
      "Oraimo Watch 5 Pro box contents",
    ]),
    palette: { body: "#26282c", accent: "#16171a" },
  },

  /* ------------------------- EARBUDS & AUDIO ------------------------ */
  {
    slug: "apple-airpods-pro-2-usb-c",
    name: "AirPods Pro 2 (USB-C)",
    brand: "Apple",
    category: "audio",
    condition: "new",
    summary: "Adaptive Audio, ANC and a USB-C charging case.",
    description:
      "AirPods Pro 2 remain the benchmark for everyday earbuds: strong noise cancellation, Adaptive Audio that blends transparency and ANC, and a case that charges over USB-C and can be found with Precision Finding.",
    price: 385_000,
    compareAtPrice: 410_000,
    stock: 8,
    warrantyMonths: 12,
    tags: ["audio", "on-sale", "featured", "bestsellers"],
    keySpecs: [
      "Active Noise Cancellation",
      "Adaptive Audio and Personalised Spatial Audio",
      "Up to 6 hours listening",
      "USB-C MagSafe case with Precision Finding",
    ],
    specs: [
      {
        group: "Audio",
        items: [
          { label: "Drivers", value: "Apple H2 custom high-excursion" },
          { label: "Noise control", value: "ANC, Adaptive, Transparency" },
          { label: "Spatial audio", value: "Personalised with head tracking" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Earbuds", value: "Up to 6 hours (30 with case)" },
          { label: "Charging", value: "USB-C MagSafe case" },
          { label: "Fast charge", value: "5 min = 1 hour listening" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "Wireless", value: "Bluetooth 5.3" },
          { label: "Codec", value: "AAC, LE Audio" },
          { label: "Water resistance", value: "IP54 buds and case" },
        ],
      },
      {
        group: "In the box",
        items: [
          { label: "Included", value: "Earbuds, USB-C case, 4 ear tip sizes" },
          { label: "Warranty", value: "12 months Olyss warranty" },
        ],
      },
    ],
    variants: [
      { storage: "—", ram: "—", colour: "White", stock: 8 },
    ],
    images: images("apple-airpods-pro-2-usb-c", [
      "AirPods Pro 2 with USB-C case, open",
      "AirPods Pro 2 earbuds close-up",
      "AirPods Pro 2 box contents",
    ]),
    featured: true,
    palette: { body: "#f2f3f5", accent: "#d7dade" },
  },
  {
    slug: "samsung-galaxy-buds3-pro",
    name: "Samsung Galaxy Buds3 Pro",
    brand: "Samsung",
    category: "audio",
    condition: "new",
    summary: "24-bit Hi-Fi audio with adaptive ANC and a blade design.",
    description:
      "The Galaxy Buds3 Pro deliver 24-bit audio over Samsung's Scalable codec, with adaptive noise cancellation that reacts to your surroundings. Best paired with a Galaxy phone.",
    price: 340_000,
    stock: 6,
    warrantyMonths: 12,
    tags: ["audio", "just-dropped"],
    keySpecs: [
      "24-bit Hi-Fi sound",
      "Adaptive Active Noise Cancellation",
      "Up to 7 hours (30 with case)",
      "IP57 water resistance",
    ],
    specs: [
      {
        group: "Audio",
        items: [
          { label: "Drivers", value: "11mm + 6.5mm two-way" },
          { label: "Noise control", value: "Adaptive ANC, Ambient sound" },
          { label: "Spatial audio", value: "360 Audio with head tracking" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Earbuds", value: "Up to 7 hours (30 with case)" },
          { label: "Charging", value: "USB-C wireless case" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "Wireless", value: "Bluetooth 5.4" },
          { label: "Codec", value: "SSC, AAC, SBC" },
          { label: "Water resistance", value: "IP57" },
        ],
      },
      {
        group: "In the box",
        items: [
          { label: "Included", value: "Earbuds, case, 3 ear tip sizes" },
          { label: "Warranty", value: "12 months Olyss warranty" },
        ],
      },
    ],
    variants: [
      { storage: "—", ram: "—", colour: "Silver", stock: 4 },
      { storage: "—", ram: "—", colour: "White", stock: 2 },
    ],
    images: images("samsung-galaxy-buds3-pro", [
      "Galaxy Buds3 Pro in silver, open case",
      "Galaxy Buds3 Pro earbuds close-up",
      "Galaxy Buds3 Pro box contents",
    ]),
    justDropped: true,
    palette: { body: "#c9ccd1", accent: "#a4a8ae" },
  },
  {
    slug: "jbl-tour-pro-2",
    name: "JBL Tour Pro 2",
    brand: "JBL",
    category: "audio",
    condition: "new",
    summary: "Smart charging case with a touchscreen and true ANC.",
    description:
      "The standout feature is the case: a 1.45-inch touchscreen that controls your music, calls and ANC without reaching for your phone. Sound is warm, punchy JBL with excellent noise cancellation.",
    price: 420_000,
    stock: 4,
    warrantyMonths: 12,
    tags: ["audio", "featured"],
    keySpecs: [
      "1.45-inch touchscreen smart case",
      "True Adaptive Noise Cancelling",
      "Up to 8 hours (40 with case)",
      "Six microphones for clear calls",
    ],
    specs: [
      {
        group: "Audio",
        items: [
          { label: "Drivers", value: "10mm dynamic" },
          { label: "Noise control", value: "True Adaptive ANC" },
          { label: "Spatial audio", value: "JBL Spatial Sound" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Earbuds", value: "Up to 8 hours (40 with case)" },
          { label: "Charging", value: "USB-C + Qi wireless" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "Wireless", value: "Bluetooth 5.3" },
          { label: "Codec", value: "AAC, SBC" },
          { label: "Water resistance", value: "IPX5" },
        ],
      },
      {
        group: "In the box",
        items: [
          { label: "Included", value: "Earbuds, smart case, 6 ear tip sizes" },
          { label: "Warranty", value: "12 months Olyss warranty" },
        ],
      },
    ],
    variants: [
      { storage: "—", ram: "—", colour: "Black", stock: 4 },
    ],
    images: images("jbl-tour-pro-2", [
      "JBL Tour Pro 2 with touchscreen case",
      "JBL Tour Pro 2 earbuds",
      "JBL Tour Pro 2 box contents",
    ]),
    featured: true,
    palette: { body: "#232427", accent: "#141517" },
  },
  {
    slug: "jbl-live-770nc",
    name: "JBL Live 770NC",
    brand: "JBL",
    category: "audio",
    condition: "new",
    summary: "Over-ear ANC headphones with 70 hours of battery.",
    description:
      "When you want isolation for long flights or a loud office, the Live 770NC deliver adaptive noise cancellation, multipoint Bluetooth and a battery that outlasts your week.",
    price: 265_000,
    compareAtPrice: 295_000,
    stock: 6,
    warrantyMonths: 12,
    tags: ["audio", "on-sale", "headphones", "bestsellers"],
    keySpecs: [
      "Adaptive Noise Cancelling",
      "Up to 70 hours battery (40 with ANC)",
      "Multipoint Bluetooth",
      "Voice assistant and hands-free calls",
    ],
    specs: [
      {
        group: "Audio",
        items: [
          { label: "Drivers", value: "40mm dynamic" },
          { label: "Noise control", value: "Adaptive ANC, Ambient Aware" },
          { label: "Spatial audio", value: "JBL Spatial Sound" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "Up to 70 hours (ANC off)" },
          { label: "Charging", value: "USB-C — 5 min = 5 hours" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "Wireless", value: "Bluetooth 5.3, multipoint" },
          { label: "Codec", value: "AAC, SBC" },
          { label: "Wired", value: "3.5mm cable included" },
        ],
      },
      {
        group: "In the box",
        items: [
          { label: "Included", value: "Headphones, case, USB-C cable, 3.5mm cable" },
          { label: "Warranty", value: "12 months Olyss warranty" },
        ],
      },
    ],
    variants: [
      { storage: "—", ram: "—", colour: "Black", stock: 4 },
      { storage: "—", ram: "—", colour: "Blue", stock: 2 },
    ],
    images: images("jbl-live-770nc", [
      "JBL Live 770NC over-ear headphones",
      "JBL Live 770NC ear cup detail",
      "JBL Live 770NC with travel case",
    ]),
    palette: { body: "#1f2124", accent: "#131416" },
  },
  {
    slug: "sony-wh-1000xm5",
    name: "Sony WH-1000XM5",
    brand: "Sony",
    category: "audio",
    condition: "new",
    summary: "The noise-cancelling benchmark for travellers.",
    description:
      "Eight microphones and two processors make the XM5 the quietest headphones most people will ever own. 30 hours of battery, crystal-clear call quality and a fold-flat travel case.",
    price: 620_000,
    stock: 3,
    warrantyMonths: 12,
    tags: ["audio", "headphones", "featured"],
    keySpecs: [
      "Industry-leading noise cancellation",
      "Up to 30 hours battery",
    ],
    specs: [
      {
        group: "Audio",
        items: [
          { label: "Drivers", value: "30mm carbon fibre" },
          { label: "Noise control", value: "Adaptive Noise Cancelling, 8 mics" },
          { label: "Spatial audio", value: "360 Reality Audio" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Battery", value: "Up to 30 hours (ANC on)" },
          { label: "Charging", value: "USB-C — 3 min = 3 hours" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "Wireless", value: "Bluetooth 5.2, multipoint" },
          { label: "Codec", value: "LDAC, AAC, SBC" },
          { label: "Wired", value: "3.5mm cable included" },
        ],
      },
      {
        group: "In the box",
        items: [
          { label: "Included", value: "Headphones, case, USB-C cable, 3.5mm cable" },
          { label: "Warranty", value: "12 months Olyss warranty" },
        ],
      },
    ],
    variants: [
      { storage: "—", ram: "—", colour: "Black", stock: 2 },
      { storage: "—", ram: "—", colour: "Midnight Blue", stock: 1 },
    ],
    images: images("sony-wh-1000xm5", [
      "Sony WH-1000XM5 in black",
      "Sony WH-1000XM5 ear cup detail",
      "Sony WH-1000XM5 with travel case",
    ]),
    featured: true,
    palette: { body: "#1e1f22", accent: "#121316" },
  },
  {
    slug: "oraimo-freepods-4",
    name: "Oraimo FreePods 4",
    brand: "Oraimo",
    category: "audio",
    condition: "new",
    summary: "The best-selling budget earbuds in Nigeria.",
    description:
      "Affordable, reliable and everywhere: the FreePods 4 give you ENC for calls, low-latency gaming mode and a case that charges your phone in a pinch. Hard to beat under ₦70,000.",
    price: 62_000,
    compareAtPrice: 72_000,
    stock: 20,
    warrantyMonths: 12,
    tags: ["audio", "budget", "on-sale", "bestsellers"],
    keySpecs: [
      "ENC dual-microphone calls",
      "Low-latency game mode",
      "Up to 5 hours (28 with case)",
      "IPX5 sweat resistant",
    ],
    specs: [
      {
        group: "Audio",
        items: [
          { label: "Drivers", value: "13mm dynamic" },
          { label: "Noise control", value: "ENC for calls" },
          { label: "Modes", value: "Game mode (60ms latency)" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Earbuds", value: "Up to 5 hours (28 with case)" },
          { label: "Charging", value: "USB-C" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "Wireless", value: "Bluetooth 5.3" },
          { label: "Codec", value: "AAC, SBC" },
          { label: "Water resistance", value: "IPX5" },
        ],
      },
      {
        group: "In the box",
        items: [
          { label: "Included", value: "Earbuds, case, 3 ear tip sizes" },
          { label: "Warranty", value: "12 months Olyss warranty" },
        ],
      },
    ],
    variants: [
      { storage: "—", ram: "—", colour: "Black", stock: 10 },
      { storage: "—", ram: "—", colour: "White", stock: 10 },
    ],
    images: images("oraimo-freepods-4", [
      "Oraimo FreePods 4 with open case",
      "Oraimo FreePods 4 earbuds",
      "Oraimo FreePods 4 box contents",
    ]),
    palette: { body: "#212226", accent: "#141518" },
  },
  {
    slug: "oraimo-spacebuds",
    name: "Oraimo SpaceBuds",
    brand: "Oraimo",
    category: "audio",
    condition: "new",
    summary: "ANC on a budget with a punchy bass signature.",
    description:
      "Active noise cancellation under ₦50,000 is a genuine achievement. The SpaceBuds cut out office and commute noise, hold a charge all day and come with a wireless-charging case.",
    price: 48_000,
    stock: 18,
    warrantyMonths: 12,
    tags: ["audio", "budget", "bestsellers"],
    keySpecs: [
      "Active Noise Cancellation",
      "Up to 6 hours (26 with case)",
      "Wireless charging case",
      "IPX5 sweat resistant",
    ],
    specs: [
      {
        group: "Audio",
        items: [
          { label: "Drivers", value: "12mm dynamic" },
          { label: "Noise control", value: "ANC + Transparency" },
          { label: "Modes", value: "Game mode (60ms latency)" },
        ],
      },
      {
        group: "Battery & charging",
        items: [
          { label: "Earbuds", value: "Up to 6 hours (26 with case)" },
          { label: "Charging", value: "USB-C + Qi wireless" },
        ],
      },
      {
        group: "Connectivity",
        items: [
          { label: "Wireless", value: "Bluetooth 5.3" },
          { label: "Codec", value: "AAC, SBC" },
          { label: "Water resistance", value: "IPX5" },
        ],
      },
      {
        group: "In the box",
        items: [
          { label: "Included", value: "Earbuds, wireless case, 3 ear tip sizes" },
          { label: "Warranty", value: "12 months Olyss warranty" },
        ],
      },
    ],
    variants: [
      { storage: "—", ram: "—", colour: "Black", stock: 9 },
      { storage: "—", ram: "—", colour: "White", stock: 9 },
    ],
    images: images("oraimo-spacebuds", [
      "Oraimo SpaceBuds with wireless case",
      "Oraimo SpaceBuds earbuds",
      "Oraimo SpaceBuds box contents",
    ]),
    palette: { body: "#26272b", accent: "#16171a" },
  },
];
