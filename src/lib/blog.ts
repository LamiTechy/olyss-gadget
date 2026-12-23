export type BlogSection = {
  heading?: string;
  paragraphs?: string[];
  list?: string[];
  ordered?: boolean;
};

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readMinutes: number;
  image: string;
  imageAlt: string;
  sections: BlogSection[];
};

export const blogPosts: BlogPost[] = [
  {
    slug: "how-to-check-a-used-iphone",
    title: "How to check a used iPhone before you pay",
    excerpt:
      "A practical checklist for UK used iPhones: iCloud lock, battery health, IMEI, Face ID, cameras and the hidden things sellers hope you miss.",
    category: "Buying guide",
    date: "2026-11-18",
    readMinutes: 6,
    image: "/products/apple-iphone-13-128gb-uk-used-1.jpg",
    imageAlt: "Inspected UK used iPhone on a soft backdrop",
    sections: [
      {
        paragraphs: [
          "A used iPhone can be the smartest way to get a great camera and years of updates without paying flagship money. But the difference between a bargain and a headache is a ten-minute check. Here is exactly what we look at before any iPhone goes on our shelf in Lagos.",
        ],
      },
      {
        heading: "1. Start with the IMEI",
        paragraphs: [
          "Dial *#06# on the phone to show the IMEI. Compare it with the number printed on the box or the SIM tray, then check the model in Settings → General → About. On newer iPhones you can also tap the serial number to see the model and warranty status.",
          "Ask the seller for an IMEI check report. It should say the phone is clean — not reported lost, stolen or blocked.",
        ],
      },
      {
        heading: "2. Confirm iCloud is signed out",
        paragraphs: [
          "Go to Settings and check that no Apple ID is signed in at the top. Then go to Settings → General → Transfer or Reset iPhone. If the seller's Apple ID is still linked, the phone is activation locked and should not be bought.",
          "Never accept a phone where the seller says they will remove iCloud later. It must be done in front of you.",
        ],
      },
      {
        heading: "3. Read the battery health",
        paragraphs: [
          "Open Settings → Battery → Battery Health & Charging. We publish the battery health percentage for every used iPhone. 85% and above is healthy; 80–84% is fine for another year; below 80% means a new battery is due soon.",
          "Look at Maximum Capacity and also check Peak Performance Capability — it should say the battery supports normal peak performance.",
        ],
      },
      {
        heading: "4. Test Face ID or Touch ID and the cameras",
        list: [
          "Set up Face ID or Touch ID — a cheap screen replacement often breaks biometrics.",
          "Open the Camera app and try all lenses: wide, ultra-wide and telephoto (zoom). Blurry or shaky photos point to a bad lens.",
          "Test the front camera and record a short video to check the microphone.",
        ],
      },
      {
        heading: "5. Check the screen and the body",
        list: [
          "Look for bright spots, dead pixels and lines on a white background.",
          "Tilt the phone under light to spot micro-scratches on the glass and frame.",
          "Test 3D Touch or Haptic Touch and the volume and mute buttons.",
          "Check the charging port holds the cable firm.",
        ],
      },
      {
        heading: "6. Check network lock and eSIM",
        paragraphs: [
          "Every used iPhone we sell is network unlocked. Bring a SIM from another network and confirm you get signal. For eSIM-only models, ask the seller to show that the eSIM IMEI is present in Settings → General → About.",
        ],
      },
      {
        heading: "The short version",
        paragraphs: [
          "IMEI clean, iCloud signed out, battery health healthy, Face ID working, cameras clear, network unlocked. If any of those fail, walk away — or ask us. Every used iPhone at Olyss Gadget is checked against this list and listed with its battery health.",
        ],
      },
    ],
  },
  {
    slug: "best-phones-under-300000",
    title: "Best phones under ₦300,000 in Nigeria right now",
    excerpt:
      "You don't need flagship money for a reliable phone. These are the phones we recommend under ₦300,000 for battery, camera and everyday speed.",
    category: "Buying guide",
    date: "2026-11-25",
    readMinutes: 5,
    image: "/products/samsung-galaxy-a15-1.jpg",
    imageAlt: "Budget smartphone on a soft backdrop",
    sections: [
      {
        paragraphs: [
          "Under ₦300,000 is where most Nigerian buyers shop — and it is no longer a compromise. You can get a big battery, a bright screen and a capable camera if you pick the right model. Here is what we recommend from our own stock.",
        ],
      },
      {
        heading: "Samsung Galaxy A15 — the all-rounder",
        paragraphs: [
          "A reliable pick if you want a well-known brand, a big AMOLED screen and long battery life. It is a sensible first smartphone or a dependable second phone, and it carries a 12-month warranty.",
        ],
      },
      {
        heading: "Tecno Spark 20 and Infinix Hot 40i — the battery champs",
        paragraphs: [
          "Both phones pack 5,000mAh batteries that comfortably go a full day of heavy use. The Spark 20 has a smooth 90Hz screen; the Hot 40i keeps it simple. For students and riders who live on their phones, these are strong value.",
        ],
      },
      {
        heading: "itel S24 and A70 — the lowest prices",
        paragraphs: [
          "If the budget is tight, the itel S24 gives you a clean look and a bright display at a very low price. The A70 is the honest basic phone — calls, WhatsApp, banking apps and photos without fuss.",
        ],
      },
      {
        heading: "Should you buy UK used instead?",
        paragraphs: [
          "A used flagship from two or three years ago can cost the same as a new budget phone. You get a much better camera and more raw power, but you must check battery health. Every UK used phone we sell has its battery health published, which makes it easy to compare.",
        ],
      },
      {
        heading: "How to choose",
        list: [
          "Want battery life? Get a 5,000mAh Tecno or Infinix.",
          "Want the best camera on a budget? Look at a used flagship or the Tecno Camon range.",
          "Want brand support and updates? Stick with Samsung Galaxy A series.",
          "Buying for a parent or first-time user? Choose a simple, well-known model and add a case.",
        ],
      },
      {
        paragraphs: [
          "Browse every phone we have under ₦300,000 in the shop, or use Find My Gadget to shortlist three that match your budget and main use.",
        ],
      },
    ],
  },
  {
    slug: "best-phones-for-photos",
    title: "Best phones for photos in Nigeria: what actually matters",
    excerpt:
      "Megapixels are not the whole story. Here is how we judge a camera — and the phones we point photographers, creators and parents toward.",
    category: "Buying guide",
    date: "2026-12-04",
    readMinutes: 6,
    image: "/products/google-pixel-7a-128gb-uk-used-1.jpg",
    imageAlt: "Camera-focused smartphone on a soft backdrop",
    sections: [
      {
        paragraphs: [
          "Every box claims a 50MP or 108MP camera. In real life, the difference between a great photo and a grainy one comes down to the sensor, the processor and the software. Here is what to look for — and what we recommend.",
        ],
      },
      {
        heading: "Five things that matter more than megapixels",
        list: [
          "Sensor size: a larger sensor takes in more light, so night and indoor photos are cleaner.",
          "Optical zoom: a real telephoto lens beats digital zoom every time.",
          "Video stabilisation: look for OIS — optical image stabilisation — if you shoot video.",
          "Processor: faster chips process night mode and HDR quicker, so you miss fewer shots.",
          "Selfie camera: check it in normal room light, not just the shop's bright lamp.",
        ],
      },
      {
        heading: "Our picks for photos",
        paragraphs: [
          "iPhone 15 Pro Max — the best all-round video and photo phone on the shelf. The 5x zoom is genuinely useful for events and school plays.",
          "Samsung Galaxy S24 Ultra — huge zoom range, crisp night shots and the S Pen for editing on the go.",
          "Google Pixel 8 Pro — the smartest photo processing. Point-and-shoot results at night are superb, especially for people who want great photos without editing.",
        ],
      },
      {
        heading: "Best value photo phones",
        paragraphs: [
          "A UK used Pixel 7a or Pixel 8 Pro gives you flagship-level photo software for much less than new. The Tecno Camon 30 is the best new budget camera phone we stock, with a solid night mode and a sharp selfie camera.",
        ],
      },
      {
        heading: "Quick camera test in store",
        paragraphs: [
          "Take the same photo with each phone: one in bright light, one indoors, one at night if you can. Zoom in on faces and text. Compare video with a short clip while walking — stabilisation shows immediately.",
        ],
      },
      {
        paragraphs: [
          "Use Find My Gadget and pick “Photos & video” to see three camera-led picks that fit your budget.",
        ],
      },
    ],
  },
  {
    slug: "how-to-check-imei-and-battery-health",
    title: "How to check a phone's IMEI and battery health",
    excerpt:
      "Two checks that tell you most of what you need to know about a used phone — how to find the IMEI, check it, and read battery health on iPhone and Android.",
    category: "Tech guide",
    date: "2026-12-12",
    readMinutes: 5,
    image: "/products/apple-iphone-14-pro-256gb-uk-used-1.jpg",
    imageAlt: "Used smartphone showing health information",
    sections: [
      {
        paragraphs: [
          "Whether you are buying from us, a friend or a market stall, two checks go a long way: the IMEI and the battery health. Here is how to do both in under five minutes.",
        ],
      },
      {
        heading: "What is an IMEI?",
        paragraphs: [
          "The IMEI (International Mobile Equipment Identity) is a unique 15-digit number that identifies a phone. It can show whether the device is blacklisted, stolen or locked to a network. It is also written on your receipt and warranty card when you buy from us.",
        ],
      },
      {
        heading: "How to find the IMEI",
        list: [
          "Dial *#06# on the phone — the IMEI appears on screen.",
          "iPhone: Settings → General → About → IMEI.",
          "Android: Settings → About phone → Status or IMEI information.",
          "Check it matches the box and the SIM tray.",
        ],
      },
      {
        heading: "How to check an IMEI",
        paragraphs: [
          "Use a reputable IMEI checker or ask the seller for a report. Look for three things: the model matches, the status is clean, and it is not listed as lost or stolen. For iPhones, checking the serial number on Apple's coverage page also shows the model and whether the device is still recognised.",
        ],
      },
      {
        heading: "Battery health on iPhone",
        paragraphs: [
          "Open Settings → Battery → Battery Health & Charging. Maximum Capacity tells you how much charge the battery holds compared with new. 85% or higher is healthy; below 80% means you should expect to replace the battery.",
        ],
      },
      {
        heading: "Battery health on Android",
        paragraphs: [
          "Samsung phones show battery info under Settings → Device care → Battery or Settings → Battery and device care. Many brands do not show a health percentage — in that case, a third-party app or a service check is the best option.",
          "At Olyss Gadget we read battery health directly from each used device and publish it on the product page, so you can compare before you buy.",
        ],
      },
      {
        heading: "A note on battery-friendly charging",
        list: [
          "Use the charger that came with the phone or a reputable brand.",
          "Avoid charging under a pillow or blanket.",
          "Enable optimised charging if your phone has it.",
          "Keep the phone out of direct sun in the car.",
        ],
      },
      {
        paragraphs: [
          "If you are checking a phone you already bought from us and something looks wrong, message us on WhatsApp with your order number — we will take a look under your warranty.",
        ],
      },
    ],
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug);
}

export function formatPostDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
