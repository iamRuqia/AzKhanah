import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ───────────── Enums ───────────── */
export const userRoleEnum = pgEnum("user_role", ["seller", "customer", "admin"]);
export const accountStatusEnum = pgEnum("account_status", ["active", "suspended"]);
export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "accepted",
  "rejected",
  "processing",
  "completed",
  "cancelled",
]);
export const listingStatusEnum = pgEnum("listing_status", ["active", "hidden"]);
export const reportStatusEnum = pgEnum("report_status", ["open", "resolved", "dismissed"]);
export const expenseCategoryEnum = pgEnum("expense_category", [
  "materials",
  "packaging",
  "transport",
  "tools",
  "rent_utilities",
  "marketing",
  "wages",
  "other",
]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/* ───────────── Users & sessions ───────────── */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Normalized E.164 Afghan mobile number, e.g. +93700123456 */
    phone: text("phone").notNull(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    role: userRoleEnum("role").notNull().default("seller"),
    status: accountStatusEnum("status").notNull().default("active"),
    avatarUrl: text("avatar_url"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("users_phone_uq").on(t.phone), index("users_role_idx").on(t.role)],
);

export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 hash of the session token (the raw token only lives in the cookie) */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** Shared fixed-window counters. One row per key, so every server instance enforces the same limit. */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("rate_limits_reset_idx").on(t.resetAt)],
);

/* ───────────── Sellers & shops ───────────── */
export const sellerProfiles = pgTable("seller_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  city: text("city").notNull(),
  neighborhood: text("neighborhood"),
  createdAt: createdAt(),
});

export const shops = pgTable(
  "shops",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    /** City + optional neighborhood only — the exact home address is never stored. */
    city: text("city").notNull(),
    area: text("area"),
    logoUrl: text("logo_url"),
    coverUrl: text("cover_url"),
    /** Normalized E.164 number used for the WhatsApp contact button */
    whatsapp: text("whatsapp"),
    status: accountStatusEnum("status").notNull().default("active"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("shops_slug_uq").on(t.slug),
    uniqueIndex("shops_owner_uq").on(t.ownerId),
    index("shops_city_idx").on(t.city),
  ],
);

export const shopSettings = pgTable("shop_settings", {
  shopId: uuid("shop_id")
    .primaryKey()
    .references(() => shops.id, { onDelete: "cascade" }),
  acceptsOrders: boolean("accepts_orders").notNull().default(true),
  deliveryAreas: text("delivery_areas"),
  deliveryFee: integer("delivery_fee").notNull().default(0),
  paymentNote: text("payment_note"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ───────────── Catalog ───────────── */
export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    nameFa: text("name_fa").notNull(),
    icon: text("icon").notNull().default("package"),
    sortOrder: integer("sort_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
  },
  (t) => [uniqueIndex("categories_slug_uq").on(t.slug)],
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    shopId: uuid("shop_id")
      .notNull()
      .references(() => shops.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description"),
    /** Selling price in whole AFN */
    price: integer("price").notNull(),
    /** Optional cost price in AFN — only visible to the seller, used for profit estimates */
    costPrice: integer("cost_price"),
    stock: integer("stock").notNull().default(0),
    available: boolean("available").notNull().default(true),
    /** "hidden" is set by moderators; sellers cannot override it */
    status: listingStatusEnum("status").notNull().default("active"),
    soldCount: integer("sold_count").notNull().default(0),
    viewCount: integer("view_count").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("products_shop_idx").on(t.shopId),
    index("products_category_idx").on(t.categoryId),
    index("products_created_idx").on(t.createdAt),
    check("products_price_nonneg", sql`${t.price} >= 0`),
    check("products_stock_nonneg", sql`${t.stock} >= 0`),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("product_images_product_idx").on(t.productId)],
);

/* ───────────── Customers & orders ───────────── */
/** Per-shop customer records (a seller's private CRM). A phone number maps to one row per shop. */
export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    shopId: uuid("shop_id")
      .notNull()
      .references(() => shops.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("customers_shop_phone_uq").on(t.shopId, t.phone)],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Unguessable public tracking code, e.g. AK-7F3K9QXD2M */
    code: text("code").notNull(),
    shopId: uuid("shop_id")
      .notNull()
      .references(() => shops.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    // Snapshot of the customer's details at order time
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    deliveryCity: text("delivery_city").notNull(),
    deliveryAddress: text("delivery_address").notNull(),
    note: text("note"),
    status: orderStatusEnum("status").notNull().default("pending"),
    subtotal: integer("subtotal").notNull(),
    deliveryFee: integer("delivery_fee").notNull().default(0),
    total: integer("total").notNull(),
    rejectReason: text("reject_reason"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("orders_code_uq").on(t.code),
    index("orders_shop_status_idx").on(t.shopId, t.status),
    index("orders_shop_created_idx").on(t.shopId, t.createdAt),
    index("orders_customer_idx").on(t.customerId),
    check("orders_total_nonneg", sql`${t.total} >= 0`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    /** Kept nullable so deleting a product never destroys order history */
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    // Snapshots
    title: text("title").notNull(),
    imageUrl: text("image_url"),
    unitPrice: integer("unit_price").notNull(),
    unitCost: integer("unit_cost"),
    quantity: integer("quantity").notNull(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    index("order_items_product_idx").on(t.productId),
    check("order_items_qty_pos", sql`${t.quantity} > 0`),
  ],
);

/* ───────────── Accounting ───────────── */
export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    shopId: uuid("shop_id")
      .notNull()
      .references(() => shops.id, { onDelete: "cascade" }),
    category: expenseCategoryEnum("category").notNull().default("other"),
    amount: integer("amount").notNull(),
    note: text("note"),
    spentOn: date("spent_on").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("expenses_shop_date_idx").on(t.shopId, t.spentOn),
    check("expenses_amount_pos", sql`${t.amount} > 0`),
  ],
);

/**
 * Sales made outside the app (WhatsApp, in person). Counted as income in the accounting reports
 * so sellers' revenue and profit are not understated. `cost` is the seller's cost for that sale (optional).
 */
export const manualSales = pgTable(
  "manual_sales",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    shopId: uuid("shop_id")
      .notNull()
      .references(() => shops.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    cost: integer("cost").notNull().default(0),
    note: text("note"),
    soldOn: date("sold_on").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("manual_sales_shop_date_idx").on(t.shopId, t.soldOn),
    check("manual_sales_amount_pos", sql`${t.amount} > 0`),
    check("manual_sales_cost_nonneg", sql`${t.cost} >= 0`),
  ],
);

/* ───────────── Trust & safety ───────────── */
/** Future-ready: reviews are modelled but not exposed in the MVP UI. */
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    shopId: uuid("shop_id")
      .notNull()
      .references(() => shops.id, { onDelete: "cascade" }),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    rating: integer("rating").notNull(),
    comment: text("comment"),
    createdAt: createdAt(),
  },
  (t) => [
    index("reviews_product_idx").on(t.productId),
    check("reviews_rating_range", sql`${t.rating} between 1 and 5`),
  ],
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    details: text("details"),
    reporterContact: text("reporter_contact"),
    status: reportStatusEnum("status").notNull().default("open"),
    createdAt: createdAt(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [index("reports_status_idx").on(t.status)],
);

/* ───────────── Relations ───────────── */
export const usersRelations = relations(users, ({ one }) => ({
  sellerProfile: one(sellerProfiles, { fields: [users.id], references: [sellerProfiles.userId] }),
  shop: one(shops, { fields: [users.id], references: [shops.ownerId] }),
}));

export const shopsRelations = relations(shops, ({ one, many }) => ({
  owner: one(users, { fields: [shops.ownerId], references: [users.id] }),
  settings: one(shopSettings, { fields: [shops.id], references: [shopSettings.shopId] }),
  products: many(products),
  orders: many(orders),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  shop: one(shops, { fields: [products.shopId], references: [shops.id] }),
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  images: many(productImages),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  shop: one(shops, { fields: [orders.shopId], references: [shops.id] }),
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}));

export const customersRelations = relations(customers, ({ one, many }) => ({
  shop: one(shops, { fields: [customers.shopId], references: [shops.id] }),
  orders: many(orders),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  product: one(products, { fields: [reports.productId], references: [products.id] }),
}));

export type User = typeof users.$inferSelect;
export type Shop = typeof shops.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
export type ExpenseCategory = (typeof expenseCategoryEnum.enumValues)[number];
