import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { addDays, kabulDate } from "@/lib/dates";
import { likeEscape } from "@/lib/validation";
import { normalizeText, toLatinDigits } from "@/lib/format";

const { orders, orderItems, products, productImages, categories, customers, expenses, manualSales } = schema;

/**
 * Every function here takes `shopId` as its first argument and filters by it.
 * Callers get `shopId` from `requireSeller()` (the signed-in user's own shop) — never from client input.
 */

const DAY = (col: string) => sql.raw(`(${col} at time zone 'Asia/Kabul')::date`);
const TODAY = sql.raw(`(now() at time zone 'Asia/Kabul')::date`);
const COUNTED = sql.raw(`status in ('pending','accepted','processing','completed')`);

/* ───── Dashboard ───── */
export async function getDashboardStats(shopId: string) {
  const [agg] = await db
    .select({
      totalOrders: sql<number>`count(*)`.mapWith(Number),
      pending: sql<number>`count(*) filter (where status = 'pending')`.mapWith(Number),
      todaySales: sql<number>`coalesce(sum(total) filter (where ${COUNTED} and ${DAY("created_at")} = ${TODAY}), 0)`.mapWith(Number),
      todayOrders: sql<number>`count(*) filter (where ${DAY("created_at")} = ${TODAY})`.mapWith(Number),
      revenue: sql<number>`coalesce(sum(total) filter (where status = 'completed'), 0)`.mapWith(Number),
    })
    .from(orders)
    .where(eq(orders.shopId, shopId));

  const [cogsRow] = await db
    .select({ cogs: sql<number>`coalesce(sum(coalesce(${orderItems.unitCost}, 0) * ${orderItems.quantity}), 0)`.mapWith(Number) })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(eq(orders.shopId, shopId), eq(orders.status, "completed")));

  const [expRow] = await db
    .select({ total: sql<number>`coalesce(sum(amount), 0)`.mapWith(Number) })
    .from(expenses)
    .where(eq(expenses.shopId, shopId));

  const [prodRow] = await db
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(products)
    .where(eq(products.shopId, shopId));

  const [man] = await db
    .select({
      total: sql<number>`coalesce(sum(amount), 0)`.mapWith(Number),
      cost: sql<number>`coalesce(sum(cost), 0)`.mapWith(Number),
      today: sql<number>`coalesce(sum(amount) filter (where sold_on = ${TODAY}), 0)`.mapWith(Number),
    })
    .from(manualSales)
    .where(eq(manualSales.shopId, shopId));

  // Last 7 days of booked sales (Kabul days), zero-filled
  const from = addDays(kabulDate(), -6);
  const perDay = await db
    .select({
      day: sql<string>`${DAY("created_at")}::text`,
      total: sql<number>`coalesce(sum(total), 0)`.mapWith(Number),
      n: sql<number>`count(*)`.mapWith(Number),
    })
    .from(orders)
    .where(and(eq(orders.shopId, shopId), sql`${COUNTED}`, sql`${DAY("created_at")} >= ${from}::date`))
    .groupBy(DAY("created_at"));
  // Sales recorded by hand (WhatsApp / in person) count too
  const manualPerDay = await db
    .select({
      day: sql<string>`${manualSales.soldOn}::text`,
      total: sql<number>`coalesce(sum(amount), 0)`.mapWith(Number),
      n: sql<number>`count(*)`.mapWith(Number),
    })
    .from(manualSales)
    .where(and(eq(manualSales.shopId, shopId), sql`sold_on >= ${from}::date`))
    .groupBy(manualSales.soldOn);
  const manualByDay = new Map(manualPerDay.map((r) => [r.day, r]));
  const byDay = new Map(perDay.map((r) => [r.day, r]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(from, i);
    return {
      day,
      total: (byDay.get(day)?.total ?? 0) + (manualByDay.get(day)?.total ?? 0),
      count: (byDay.get(day)?.n ?? 0) + (manualByDay.get(day)?.n ?? 0),
    };
  });

  return {
    ...agg,
    todaySales: agg.todaySales + man.today,
    revenue: agg.revenue + man.total,
    manualRevenue: man.total,
    totalProducts: prodRow.n,
    estimatedProfit: agg.revenue + man.total - cogsRow.cogs - man.cost - expRow.total,
    week,
  };
}

export async function getPendingCount(shopId: string): Promise<number> {
  const [r] = await db
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(orders)
    .where(and(eq(orders.shopId, shopId), eq(orders.status, "pending")));
  return r.n;
}

/* ───── Orders ───── */
export async function listOrders(shopId: string, status?: OrderStatus, limit = 100) {
  return db
    .select({
      id: orders.id,
      code: orders.code,
      status: orders.status,
      customerName: orders.customerName,
      customerPhone: orders.customerPhone,
      total: orders.total,
      createdAt: orders.createdAt,
      itemsCount: sql<number>`(select count(*) from ${orderItems} oi where oi.order_id = ${sql.raw('"orders"."id"')})`.mapWith(Number),
      firstItem: sql<string | null>`(select title from ${orderItems} oi where oi.order_id = ${sql.raw('"orders"."id"')} order by oi.id limit 1)`,
    })
    .from(orders)
    .where(and(eq(orders.shopId, shopId), status ? eq(orders.status, status) : undefined))
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

export async function getOrderCounts(shopId: string) {
  const rows = await db
    .select({ status: orders.status, n: sql<number>`count(*)`.mapWith(Number) })
    .from(orders)
    .where(eq(orders.shopId, shopId))
    .groupBy(orders.status);
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<OrderStatus, number>>;
}

export async function getOrderForSeller(shopId: string, id: string) {
  const [order] = await db.select().from(orders).where(and(eq(orders.id, id), eq(orders.shopId, shopId))).limit(1);
  if (!order) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.id));
  return { order, items };
}

/* ───── Customers ───── */
export async function listCustomers(shopId: string, q?: string) {
  const conds: (SQL | undefined)[] = [eq(customers.shopId, shopId)];
  for (const term of normalizeText(toLatinDigits(q ?? "")).split(/\s+/).filter(Boolean).slice(0, 3)) {
    const like = `%${likeEscape(term)}%`;
    conds.push(or(ilike(customers.name, like), ilike(customers.phone, like)));
  }
  return db
    .select({
      id: customers.id,
      name: customers.name,
      phone: customers.phone,
      createdAt: customers.createdAt,
      ordersCount: sql<number>`count(${orders.id})`.mapWith(Number),
      totalSpent: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} = 'completed'), 0)`.mapWith(Number),
      lastOrderAt: sql<Date | null>`max(${orders.createdAt})`.mapWith((v) => (v ? new Date(v) : null)),
    })
    .from(customers)
    .leftJoin(orders, eq(orders.customerId, customers.id))
    .where(and(...conds))
    .groupBy(customers.id)
    .orderBy(desc(sql`max(${orders.createdAt})`));
}

export async function getCustomerForSeller(shopId: string, id: string) {
  const [customer] = await db.select().from(customers).where(and(eq(customers.id, id), eq(customers.shopId, shopId))).limit(1);
  if (!customer) return null;
  const history = await db
    .select({ id: orders.id, code: orders.code, status: orders.status, total: orders.total, createdAt: orders.createdAt })
    .from(orders)
    .where(and(eq(orders.customerId, customer.id), eq(orders.shopId, shopId)))
    .orderBy(desc(orders.createdAt));
  const totalSpent = history.filter((o) => o.status === "completed").reduce((s, o) => s + o.total, 0);
  return { customer, history, totalSpent };
}

/* ───── Products (seller view) ───── */
export type MyProductFilter = { q?: string; category?: string; availability?: "available" | "unavailable" };

export async function listMyProducts(shopId: string, f: MyProductFilter = {}) {
  const conds: (SQL | undefined)[] = [eq(products.shopId, shopId)];
  if (f.category) conds.push(eq(products.categoryId, f.category));
  if (f.availability === "available") conds.push(eq(products.available, true));
  if (f.availability === "unavailable") conds.push(eq(products.available, false));
  for (const term of normalizeText(f.q ?? "").split(/\s+/).filter(Boolean).slice(0, 4)) {
    conds.push(ilike(products.title, `%${likeEscape(term)}%`));
  }
  return db
    .select({
      id: products.id,
      title: products.title,
      price: products.price,
      stock: products.stock,
      available: products.available,
      status: products.status,
      soldCount: products.soldCount,
      viewCount: products.viewCount,
      categoryName: categories.nameFa,
      image: sql<string | null>`(select url from ${productImages} pi where pi.product_id = ${sql.raw('"products"."id"')} order by pi.position asc, pi.id asc limit 1)`,
    })
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(and(...conds))
    .orderBy(desc(products.createdAt));
}

export async function getMyProduct(shopId: string, id: string) {
  const [product] = await db.select().from(products).where(and(eq(products.id, id), eq(products.shopId, shopId))).limit(1);
  if (!product) return null;
  const images = await db
    .select({ url: productImages.url })
    .from(productImages)
    .where(eq(productImages.productId, id))
    .orderBy(asc(productImages.position), asc(productImages.id));
  return { product, images: images.map((i) => i.url) };
}

/* ───── Accounting ───── */
export type FinanceSummary = Awaited<ReturnType<typeof getFinanceSummary>>;

/** `from`/`to` are inclusive Kabul calendar days (YYYY-MM-DD). Income is counted on the day an order was completed. */
export async function getFinanceSummary(shopId: string, from: string, to: string) {
  const inRange = (col: string) => sql`${DAY(col)} between ${from}::date and ${to}::date`;

  const [inc] = await db
    .select({
      income: sql<number>`coalesce(sum(total), 0)`.mapWith(Number),
      completed: sql<number>`count(*)`.mapWith(Number),
    })
    .from(orders)
    .where(and(eq(orders.shopId, shopId), eq(orders.status, "completed"), inRange("completed_at")));

  const [cg] = await db
    .select({ cogs: sql<number>`coalesce(sum(coalesce(${orderItems.unitCost}, 0) * ${orderItems.quantity}), 0)`.mapWith(Number) })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(eq(orders.shopId, shopId), eq(orders.status, "completed"), inRange("orders.completed_at")));

  const expenseRows = await db
    .select({
      id: expenses.id,
      category: expenses.category,
      amount: expenses.amount,
      note: expenses.note,
      spentOn: sql<string>`${expenses.spentOn}::text`,
    })
    .from(expenses)
    .where(and(eq(expenses.shopId, shopId), sql`${expenses.spentOn} between ${from}::date and ${to}::date`))
    .orderBy(desc(expenses.spentOn), desc(expenses.createdAt));

  const manualRows = await db
    .select({
      id: manualSales.id,
      amount: manualSales.amount,
      cost: manualSales.cost,
      note: manualSales.note,
      soldOn: sql<string>`${manualSales.soldOn}::text`,
    })
    .from(manualSales)
    .where(and(eq(manualSales.shopId, shopId), sql`${manualSales.soldOn} between ${from}::date and ${to}::date`))
    .orderBy(desc(manualSales.soldOn), desc(manualSales.createdAt));
  const manualIncome = manualRows.reduce((s, r) => s + r.amount, 0);
  const manualCost = manualRows.reduce((s, r) => s + r.cost, 0);

  const expenseTotal = expenseRows.reduce((s, e) => s + e.amount, 0);
  const byCategory = new Map<string, number>();
  for (const e of expenseRows) byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);

  return {
    from,
    to,
    income: inc.income + manualIncome,
    orderIncome: inc.income,
    manualIncome,
    manualSales: manualRows,
    completed: inc.completed,
    cogs: cg.cogs + manualCost,
    expenseTotal,
    profit: inc.income + manualIncome - cg.cogs - manualCost - expenseTotal,
    expenses: expenseRows,
    byCategory: [...byCategory.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount),
  };
}
