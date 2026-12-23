import {
  pgTable,
  pgEnum,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  primaryKey,
  doublePrecision,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

/* ------------------------------------------------------------------ */
/* Enums                                                              */
/* ------------------------------------------------------------------ */

export const userRole = pgEnum("user_role", ["customer", "admin"]);
export const productCondition = pgEnum("product_condition", [
  "new",
  "uk_used",
  "refurbished",
  "open_box",
]);
export const orderStatus = pgEnum("order_status", [
  "pending",
  "confirmed",
  "packed",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "refunded",
]);
export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "paid",
  "failed",
  "refunded",
  "cod_pending",
]);
export const paymentMethod = pgEnum("payment_method", [
  "paystack",
  "bank_transfer",
  "ussd",
  "card",
  "pay_on_delivery",
]);
export const reviewStatus = pgEnum("review_status", [
  "pending",
  "approved",
  "hidden",
]);
export const requestStatus = pgEnum("request_status", [
  "new",
  "reviewing",
  "replied",
  "closed",
]);

/* ------------------------------------------------------------------ */
/* Auth.js (NextAuth) tables                                          */
/* ------------------------------------------------------------------ */

export const users = pgTable(
  "users",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    name: text("name"),
    email: varchar("email", { length: 255 }).notNull(),
    emailVerified: timestamp("email_verified", { mode: "date" }),
    image: text("image"),
    passwordHash: text("password_hash"),
    role: userRole("role").notNull().default("customer"),
    phone: varchar("phone", { length: 32 }),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)]
);

export const accounts = pgTable(
  "accounts",
  {
    userId: varchar("user_id", { length: 64 }).notNull(),
    type: varchar("type", { length: 32 }).notNull(),
    provider: varchar("provider", { length: 64 }).notNull(),
    providerAccountId: varchar("provider_account_id", { length: 128 }).notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: varchar("token_type", { length: 32 }),
    scope: varchar("scope", { length: 64 }),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [
    primaryKey({ columns: [t.provider, t.providerAccountId] }),
    index("accounts_user_idx").on(t.userId),
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    sessionToken: varchar("session_token", { length: 128 }).primaryKey(),
    userId: varchar("user_id", { length: 64 }).notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)]
);

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: varchar("identifier", { length: 255 }).notNull(),
    token: varchar("token", { length: 128 }).notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })]
);

/* ------------------------------------------------------------------ */
/* Catalogue                                                          */
/* ------------------------------------------------------------------ */

/**
 * Categories are fully editable from the admin dashboard
 * (add, rename, reorder, archive) — no code changes needed.
 */
export const categories = pgTable(
  "categories",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    tagline: text("tagline"),
    description: text("description"),
    /** lucide icon name rendered in the category row */
    icon: text("icon").notNull().default("Package"),
    position: integer("position").notNull().default(0),
    archived: boolean("archived").notNull().default(false),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [uniqueIndex("categories_slug_idx").on(t.slug)]
);

export const products = pgTable(
  "products",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    categoryId: varchar("category_id", { length: 40 }).notNull(),
    condition: productCondition("condition").notNull().default("new"),

    summary: text("summary"),
    description: text("description"),

    /** Grouped spec rows: [{ group, items: [{ label, value }] }] */
    specs: jsonb("specs").notNull().default(sql`'[]'::jsonb`),
    /** Short bullet list shown as "Key specs" on the product page. */
    keySpecs: jsonb("key_specs").notNull().default(sql`'[]'::jsonb`),
    /** Media array: [{ url, alt, type }] — type is image | video */
    images: jsonb("images").notNull().default(sql`'[]'::jsonb`),

    price: integer("price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    costPrice: integer("cost_price"),
    stock: integer("stock").notNull().default(0),
    lowStockAt: integer("low_stock_at").notNull().default(3),

    warrantyMonths: integer("warranty_months").notNull().default(0),
    /** Free-text tags drive the homepage carousels. */
    tags: jsonb("tags").notNull().default(sql`'[]'::jsonb`),

    /** Trust block extras for used devices */
    batteryHealth: integer("battery_health"),
    inspection: jsonb("inspection"),
    networkLock: text("network_lock"),
    accountLock: text("account_lock"),

    rating: doublePrecision("rating").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    soldCount: integer("sold_count").notNull().default(0),
    viewCount: integer("view_count").notNull().default(0),

    featured: boolean("featured").notNull().default(false),
    justDropped: boolean("just_dropped").notNull().default(false),
    archived: boolean("archived").notNull().default(false),

    /** Denormalised lowercase blob used for full-text + fuzzy search. */
    searchText: text("search_text").notNull().default(""),

    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp("updated_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    uniqueIndex("products_slug_idx").on(t.slug),
    index("products_category_idx").on(t.categoryId),
    index("products_brand_idx").on(t.brand),
    index("products_archived_idx").on(t.archived),
    index("products_created_idx").on(t.createdAt),
  ]
);

/** Storage × RAM × colour — each row carries its own price and stock. */
export const productVariants = pgTable(
  "product_variants",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    productId: varchar("product_id", { length: 40 }).notNull(),
    storage: text("storage"),
    ram: text("ram"),
    colour: text("colour"),
    price: integer("price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    stock: integer("stock").notNull().default(0),
    sku: text("sku"),
    position: integer("position").notNull().default(0),
    archived: boolean("archived").notNull().default(false),
  },
  (t) => [
    index("variants_product_idx").on(t.productId),
    uniqueIndex("variants_sku_idx").on(t.sku),
  ]
);

export const reviews = pgTable(
  "reviews",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    productId: varchar("product_id", { length: 40 }).notNull(),
    orderId: varchar("order_id", { length: 40 }),
    authorName: text("author_name").notNull(),
    authorLocation: text("author_location"),
    rating: integer("rating").notNull(),
    title: text("title"),
    body: text("body").notNull(),
    photos: jsonb("photos").notNull().default(sql`'[]'::jsonb`),
    status: reviewStatus("status").notNull().default("approved"),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [index("reviews_product_idx").on(t.productId)]
);

export const questions = pgTable(
  "questions",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    productId: varchar("product_id", { length: 40 }).notNull(),
    question: text("question").notNull(),
    answer: text("answer"),
    askedBy: text("asked_by"),
    answeredAt: timestamp("answered_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [index("questions_product_idx").on(t.productId)]
);

/* ------------------------------------------------------------------ */
/* Orders                                                             */
/* ------------------------------------------------------------------ */

export const orders = pgTable(
  "orders",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    number: varchar("number", { length: 20 }).notNull(),

    userId: varchar("user_id", { length: 64 }),
    guest: boolean("guest").notNull().default(true),

    name: text("name").notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 32 }).notNull(),

    status: orderStatus("status").notNull().default("pending"),
    paymentStatus: paymentStatus("payment_status")
      .notNull()
      .default("pending"),
    paymentMethod: paymentMethod("payment_method").notNull().default("paystack"),
    paymentRef: text("payment_ref"),
    paidAt: timestamp("paid_at", { mode: "date" }),

    subtotal: integer("subtotal").notNull().default(0),
    discount: integer("discount").notNull().default(0),
    promoCode: text("promo_code"),
    deliveryFee: integer("delivery_fee").notNull().default(0),
    total: integer("total").notNull().default(0),

    deliveryZone: text("delivery_zone"),
    address: text("address"),
    landmark: text("landmark"),
    note: text("note"),
    pickup: boolean("pickup").notNull().default(false),
    estimatedDelivery: text("estimated_delivery"),

    statusHistory: jsonb("status_history").notNull().default(sql`'[]'::jsonb`),
    invoiceNumber: varchar("invoice_number", { length: 24 }),
    warrantyRefs: jsonb("warranty_refs").notNull().default(sql`'[]'::jsonb`),
    abandoned: boolean("abandoned").notNull().default(false),

    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp("updated_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    uniqueIndex("orders_number_idx").on(t.number),
    index("orders_user_idx").on(t.userId),
    index("orders_email_idx").on(t.email),
    index("orders_status_idx").on(t.status),
  ]
);

export const orderItems = pgTable(
  "order_items",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    orderId: varchar("order_id", { length: 40 }).notNull(),
    productId: varchar("product_id", { length: 40 }).notNull(),
    variantId: varchar("variant_id", { length: 40 }),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    slug: text("slug").notNull(),
    image: text("image"),
    variantLabel: text("variant_label"),
    condition: productCondition("condition").notNull().default("new"),
    warrantyMonths: integer("warranty_months").notNull().default(0),
    unitPrice: integer("unit_price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    qty: integer("qty").notNull(),
    imei: text("imei"),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)]
);

export const promoCodes = pgTable(
  "promo_codes",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    code: text("code").notNull(),
    percentOff: integer("percent_off"),
    amountOff: integer("amount_off"),
    minSpend: integer("min_spend").notNull().default(0),
    maxDiscount: integer("max_discount"),
    active: boolean("active").notNull().default(true),
    usageLimit: integer("usage_limit"),
    usedCount: integer("used_count").notNull().default(0),
    expiresAt: timestamp("expires_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [uniqueIndex("promo_codes_code_idx").on(t.code)]
);

export const deliveryZones = pgTable("delivery_zones", {
  id: varchar("id", { length: 40 }).primaryKey(),
  name: text("name").notNull(),
  fee: integer("fee").notNull(),
  eta: text("eta").notNull(),
  cutoff: text("cutoff"),
  cod: boolean("cod").notNull().default(false),
  active: boolean("active").notNull().default(true),
  position: integer("position").notNull().default(0),
});

export const flashSales = pgTable(
  "flash_sales",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    productIds: jsonb("product_ids").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    percentOff: integer("percent_off").default(0),
    startsAt: timestamp("starts_at", { mode: "date" }).notNull(),
    endsAt: timestamp("ends_at", { mode: "date" }).notNull(),
    active: boolean("active").notNull().default(true),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("flash_sales_active_idx").on(t.active)]
);

export const bundles = pgTable(
  "bundles",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    productIds: jsonb("product_ids").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    price: integer("price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    active: boolean("active").notNull().default(true),
    position: integer("position").notNull().default(0),
  }
);

/* ------------------------------------------------------------------ */
/* Requests, alerts, push                                             */
/* ------------------------------------------------------------------ */

export const tradeIns = pgTable(
  "trade_ins",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    name: text("name").notNull(),
    phone: varchar("phone", { length: 32 }).notNull(),
    whatsapp: varchar("whatsapp", { length: 32 }),
    deviceModel: text("device_model").notNull(),
    storage: text("storage"),
    condition: productCondition("condition").notNull().default("uk_used"),
    description: text("description"),
    photos: jsonb("photos").notNull().default(sql`'[]'::jsonb`),
    wantsProductId: varchar("wants_product_id", { length: 40 }),
    status: requestStatus("status").notNull().default("new"),
    offerAmount: integer("offer_amount"),
    adminReply: text("admin_reply"),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp("updated_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  }
);

export const instalmentRequests = pgTable(
  "instalment_requests",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    productId: varchar("product_id", { length: 40 }),
    productName: text("product_name"),
    name: text("name").notNull(),
    phone: varchar("phone", { length: 32 }).notNull(),
    email: varchar("email", { length: 255 }),
    monthlyBudget: integer("monthly_budget"),
    durationMonths: integer("duration_months"),
    status: requestStatus("status").notNull().default("new"),
    adminReply: text("admin_reply"),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp("updated_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  }
);

export const stockAlerts = pgTable(
  "stock_alerts",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    productId: varchar("product_id", { length: 40 }).notNull(),
    variantId: varchar("variant_id", { length: 40 }),
    email: varchar("email", { length: 255 }).notNull(),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
    notifiedAt: timestamp("notified_at", { mode: "date" }),
  },
  (t) => [uniqueIndex("stock_alerts_unique_idx").on(t.productId, t.email)]
);

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    endpoint: text("endpoint").notNull(),
    keys: jsonb("keys").notNull(),
    userId: varchar("user_id", { length: 64 }),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [uniqueIndex("push_endpoint_idx").on(t.endpoint)]
);

/** Price-drop and back-in-stock alerts raised from the wishlist. */
export const priceAlerts = pgTable(
  "price_alerts",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    productId: varchar("product_id", { length: 40 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    targetPrice: integer("target_price"),
    kind: varchar("kind", { length: 16 }).notNull().default("price_drop"),
    createdAt: timestamp("created_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
    notifiedAt: timestamp("notified_at", { mode: "date" }),
  },
  (t) => [uniqueIndex("price_alerts_unique_idx").on(t.productId, t.email)]
);

export const savedItems = pgTable(
  "saved_items",
  {
    userId: varchar("user_id", { length: 64 }).notNull(),
    productId: varchar("product_id", { length: 40 }).notNull(),
    savedAt: timestamp("saved_at", { mode: "date" })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })]
);

export const addresses = pgTable(
  "addresses",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    userId: varchar("user_id", { length: 64 }).notNull(),
    label: text("label").notNull().default("Home"),
    line1: text("line1").notNull(),
    line2: text("line2"),
    city: text("city").notNull(),
    state: text("state").notNull().default("Lagos"),
    zone: text("zone"),
    phone: varchar("phone", { length: 32 }),
    isDefault: boolean("is_default").notNull().default(false),
  },
  (t) => [index("addresses_user_idx").on(t.userId)]
);

/* ------------------------------------------------------------------ */
/* Relations                                                          */
/* ------------------------------------------------------------------ */

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  addresses: many(addresses),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  variants: many(productVariants),
  reviews: many(reviews),
}));

export const productVariantsRelations = relations(
  productVariants,
  ({ one }) => ({
    product: one(products, {
      fields: [productVariants.productId],
      references: [products.id],
    }),
  })
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, {
    fields: [reviews.productId],
    references: [products.id],
  }),
}));

/* ------------------------------------------------------------------ */
/* Shared row types                                                   */
/* ------------------------------------------------------------------ */

export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type Variant = typeof productVariants.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type TradeIn = typeof tradeIns.$inferSelect;
export type User = typeof users.$inferSelect;
