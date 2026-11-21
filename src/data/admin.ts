import { desc, eq, ilike, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { likeEscape } from "@/lib/validation";
import { normalizeText, toLatinDigits } from "@/lib/format";

const { users, shops, products, orders, reports, categories } = schema;

export async function getPlatformStats() {
  const one = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
  const n = sql<number>`count(*)`.mapWith(Number);
  const [totalUsers, sellers, shopCount, productCount, orderCount, openReports, gmv] = await Promise.all([
    one(db.select({ n }).from(users)),
    one(db.select({ n }).from(users).where(eq(users.role, "seller"))),
    one(db.select({ n }).from(shops)),
    one(db.select({ n }).from(products)),
    one(db.select({ n }).from(orders)),
    one(db.select({ n }).from(reports).where(eq(reports.status, "open"))),
    one(db.select({ n: sql<number>`coalesce(sum(total), 0)`.mapWith(Number) }).from(orders).where(eq(orders.status, "completed"))),
  ]);
  return { users: totalUsers, sellers, shops: shopCount, products: productCount, orders: orderCount, openReports, gmv };
}

export type Activity = { kind: "user" | "shop" | "order"; title: string; detail: string; at: Date };

export async function getRecentActivity(limit = 12): Promise<Activity[]> {
  const [u, s, o] = await Promise.all([
    db.select({ name: users.name, role: users.role, at: users.createdAt }).from(users).orderBy(desc(users.createdAt)).limit(6),
    db.select({ name: shops.name, city: shops.city, at: shops.createdAt }).from(shops).orderBy(desc(shops.createdAt)).limit(6),
    db
      .select({ code: orders.code, total: orders.total, shop: shops.name, at: orders.createdAt })
      .from(orders)
      .innerJoin(shops, eq(shops.id, orders.shopId))
      .orderBy(desc(orders.createdAt))
      .limit(6),
  ]);
  const all: Activity[] = [
    ...u.map((x) => ({ kind: "user" as const, title: x.name, detail: x.role, at: x.at })),
    ...s.map((x) => ({ kind: "shop" as const, title: x.name, detail: x.city, at: x.at })),
    ...o.map((x) => ({ kind: "order" as const, title: x.code, detail: `${x.shop} · ${x.total}`, at: x.at })),
  ];
  return all.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}

export async function listUsers(q?: string) {
  const terms = normalizeText(toLatinDigits(q ?? "")).split(/\s+/).filter(Boolean).slice(0, 3);
  const conds = terms.map((t) => or(ilike(users.name, `%${likeEscape(t)}%`), ilike(users.phone, `%${likeEscape(t)}%`)));
  return db
    .select({ id: users.id, name: users.name, phone: users.phone, role: users.role, status: users.status, createdAt: users.createdAt })
    .from(users)
    .where(conds.length ? sql.join(conds, sql` and `) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(100);
}

export async function listShopsAdmin() {
  return db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      city: shops.city,
      status: shops.status,
      createdAt: shops.createdAt,
      ownerName: users.name,
      ownerPhone: users.phone,
      productCount: sql<number>`(select count(*) from ${products} p where p.shop_id = ${sql.raw('"shops"."id"')})`.mapWith(Number),
      orderCount: sql<number>`(select count(*) from ${orders} o where o.shop_id = ${sql.raw('"shops"."id"')})`.mapWith(Number),
    })
    .from(shops)
    .innerJoin(users, eq(users.id, shops.ownerId))
    .orderBy(desc(shops.createdAt))
    .limit(200);
}

export async function listReportsAdmin() {
  return db
    .select({
      id: reports.id,
      reason: reports.reason,
      details: reports.details,
      contact: reports.reporterContact,
      status: reports.status,
      createdAt: reports.createdAt,
      productId: products.id,
      productTitle: products.title,
      productStatus: products.status,
      shopName: shops.name,
      shopSlug: shops.slug,
    })
    .from(reports)
    .innerJoin(products, eq(products.id, reports.productId))
    .innerJoin(shops, eq(shops.id, products.shopId))
    .orderBy(sql`case when ${reports.status} = 'open' then 0 else 1 end`, desc(reports.createdAt))
    .limit(200);
}

export async function listCategoriesAdmin() {
  return db
    .select({
      id: categories.id,
      slug: categories.slug,
      nameFa: categories.nameFa,
      icon: categories.icon,
      sortOrder: categories.sortOrder,
      active: categories.active,
      productCount: sql<number>`(select count(*) from ${products} p where p.category_id = ${sql.raw('"categories"."id"')})`.mapWith(Number),
    })
    .from(categories)
    .orderBy(categories.sortOrder, categories.nameFa);
}
