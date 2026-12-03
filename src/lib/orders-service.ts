import { and, asc, eq, inArray, lt, notInArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { t, fill } from "@/i18n";
import { fmtNum } from "./format";
import { newOrderCode } from "./ids";
import { RESTOCK_ON, SELLER_TRANSITIONS } from "./order-flow";
import type { CheckoutInput } from "./validation";

const { products, productImages, shops, shopSettings, customers, orders, orderItems } = schema;

class OrderError extends Error {}

export type PlacedOrder = { code: string; shopName: string; shopSlug: string; total: number };
export type PlaceResult = { ok: true; orders: PlacedOrder[] } | { ok: false; error: string };

/**
 * Creates one order per shop from a cart.
 * - Prices, stock and delivery fees are read from the DATABASE, never trusted from the client.
 * - Stock is reserved atomically (UPDATE … WHERE stock >= qty) inside one transaction:
 *   either every order is created or none is.
 */
export async function placeOrders(input: CheckoutInput): Promise<PlaceResult> {
  // Merge duplicate lines
  const qtyById = new Map<string, number>();
  for (const i of input.items) qtyById.set(i.productId, Math.min((qtyById.get(i.productId) ?? 0) + i.quantity, 100));
  const ids = [...qtyById.keys()];

  const rows = await db
    .select({
      id: products.id,
      title: products.title,
      price: products.price,
      costPrice: products.costPrice,
      stock: products.stock,
      shopId: shops.id,
      shopName: shops.name,
      shopSlug: shops.slug,
      deliveryFee: sql<number>`coalesce(${shopSettings.deliveryFee}, 0)`.mapWith(Number),
      acceptsOrders: sql<boolean>`coalesce(${shopSettings.acceptsOrders}, true)`,
    })
    .from(products)
    .innerJoin(shops, eq(shops.id, products.shopId))
    .leftJoin(shopSettings, eq(shopSettings.shopId, shops.id))
    .where(and(inArray(products.id, ids), eq(products.status, "active"), eq(products.available, true), eq(shops.status, "active")));

  if (rows.length !== ids.length) return { ok: false, error: t.cart.productGone };

  const imgRows = await db
    .select({ productId: productImages.productId, url: productImages.url })
    .from(productImages)
    .where(inArray(productImages.productId, ids))
    .orderBy(asc(productImages.position), asc(productImages.id));
  const firstImage = new Map<string, string>();
  for (const r of imgRows) if (!firstImage.has(r.productId)) firstImage.set(r.productId, r.url);

  const byShop = new Map<string, typeof rows>();
  for (const r of rows) {
    if (!r.acceptsOrders) return { ok: false, error: fill(t.cart.shopClosed, { shop: r.shopName }) };
    byShop.set(r.shopId, [...(byShop.get(r.shopId) ?? []), r]);
  }

  // Give back stock held by orders the seller never answered, so it is available to this buyer.
  await releaseStaleOrders({ shopIds: [...byShop.keys()], force: true }).catch((e) => {
    console.error("releaseStaleOrders failed", e);
    return 0;
  });

  try {
    const placed = await db.transaction(async (tx) => {
      const out: PlacedOrder[] = [];
      for (const [shopId, lines] of byShop) {
        // 1) reserve stock atomically
        for (const l of lines) {
          const qty = qtyById.get(l.id)!;
          const upd = await tx
            .update(products)
            .set({ stock: sql`${products.stock} - ${qty}`, updatedAt: new Date() })
            .where(and(eq(products.id, l.id), sql`${products.stock} >= ${qty}`))
            .returning({ id: products.id });
          if (!upd.length) throw new OrderError(fill(t.cart.stockProblem, { title: l.title }));
        }

        // 2) seller's customer record (one per shop+phone)
        const [cust] = await tx
          .insert(customers)
          .values({ shopId, name: input.name, phone: input.phone })
          .onConflictDoUpdate({ target: [customers.shopId, customers.phone], set: { name: input.name } })
          .returning({ id: customers.id });

        // 3) the order + item snapshots
        const subtotal = lines.reduce((s, l) => s + l.price * qtyById.get(l.id)!, 0);
        const deliveryFee = lines[0].deliveryFee;
        const code = newOrderCode();
        const [order] = await tx
          .insert(orders)
          .values({
            code,
            shopId,
            customerId: cust.id,
            customerName: input.name,
            customerPhone: input.phone,
            deliveryCity: input.city,
            deliveryAddress: input.address,
            note: input.note,
            subtotal,
            deliveryFee,
            total: subtotal + deliveryFee,
          })
          .returning({ id: orders.id });
        await tx.insert(orderItems).values(
          lines.map((l) => ({
            orderId: order.id,
            productId: l.id,
            title: l.title,
            imageUrl: firstImage.get(l.id) ?? null,
            unitPrice: l.price,
            unitCost: l.costPrice,
            quantity: qtyById.get(l.id)!,
          })),
        );
        out.push({ code, shopName: lines[0].shopName, shopSlug: lines[0].shopSlug, total: subtotal + deliveryFee });
      }
      return out;
    });
    return { ok: true, orders: placed };
  } catch (e) {
    if (e instanceof OrderError) return { ok: false, error: e.message };
    console.error("placeOrders failed", e);
    return { ok: false, error: t.common.unknownError };
  }
}

export type TransitionResult = { ok: true } | { ok: false; error: string };

/**
 * Moves an order to a new status, enforcing the workflow:
 *   seller:   pending→accepted|rejected · accepted→processing|cancelled · processing→completed|cancelled
 *   customer: pending→cancelled only
 * Rejected/cancelled orders return their reserved stock; completed orders bump the products' sold counters.
 * `shopId` (seller) scopes the update so one seller can never touch another seller's order.
 */
export async function transitionOrder(args: {
  orderId: string;
  to: OrderStatus;
  actor: "seller" | "customer" | "system";
  shopId?: string;
  reason?: string | null;
}): Promise<TransitionResult> {
  const { orderId, to, actor, shopId, reason } = args;
  try {
    await db.transaction(async (tx) => {
      const [order] = await tx
        .select({ id: orders.id, status: orders.status, shopId: orders.shopId })
        .from(orders)
        .where(and(eq(orders.id, orderId), shopId ? eq(orders.shopId, shopId) : undefined))
        .limit(1);
      if (!order) throw new OrderError(t.v.notFound);

      // customers and the expiry sweep may only cancel a still-pending order
      const allowed = actor === "seller" ? SELLER_TRANSITIONS[order.status] : order.status === "pending" ? (["cancelled"] as OrderStatus[]) : [];
      if (!allowed.includes(to)) throw new OrderError(t.orders.invalidTransition);

      // Compare-and-set on the current status guards against double clicks / races.
      const upd = await tx
        .update(orders)
        .set({
          status: to,
          updatedAt: new Date(),
          completedAt: to === "completed" ? new Date() : undefined,
          rejectReason: to === "rejected" || to === "cancelled" ? (reason ?? null) : undefined,
        })
        .where(and(eq(orders.id, orderId), eq(orders.status, order.status)))
        .returning({ id: orders.id });
      if (!upd.length) throw new OrderError(t.orders.invalidTransition);

      if (RESTOCK_ON.includes(to) || to === "completed") {
        const items = await tx
          .select({ productId: orderItems.productId, quantity: orderItems.quantity })
          .from(orderItems)
          .where(eq(orderItems.orderId, orderId));
        for (const it of items) {
          if (!it.productId) continue;
          if (to === "completed") {
            await tx.update(products).set({ soldCount: sql`${products.soldCount} + ${it.quantity}` }).where(eq(products.id, it.productId));
          } else {
            await tx.update(products).set({ stock: sql`${products.stock} + ${it.quantity}` }).where(eq(products.id, it.productId));
          }
        }
      }
    });
    return { ok: true };
  } catch (e) {
    if (e instanceof OrderError) return { ok: false, error: e.message };
    console.error("transitionOrder failed", e);
    return { ok: false, error: t.common.unknownError };
  }
}

/** How long a non-forced sweep waits before the same shop (or the global sweep) may run again. */
const SWEEP_INTERVAL_MS = 60_000;
const SWEEP_BATCH = 100;
/** One run stops after this many batches so a page load cannot scan forever. 20 × 100 drains a backlog. */
const SWEEP_MAX_BATCHES = 20;
const MAX_THROTTLE_KEYS = 1_000;

/**
 * Per-shop timestamps. A visit to shop A must not skip shop B.
 * The key `"*"` is only the unscoped sweep. `force` does not read or write this map.
 */
const sweepSeenAt = new Map<string, number>();

export function clearSweepThrottle(): void {
  sweepSeenAt.clear();
}

function rememberSweep(key: string, now: number) {
  sweepSeenAt.delete(key);
  sweepSeenAt.set(key, now);
  while (sweepSeenAt.size > MAX_THROTTLE_KEYS) {
    const oldest = sweepSeenAt.keys().next().value;
    if (oldest === undefined) break;
    sweepSeenAt.delete(oldest);
  }
}

function sweepIsFresh(key: string, now: number) {
  const at = sweepSeenAt.get(key);
  return at !== undefined && now - at < SWEEP_INTERVAL_MS;
}

/**
 * Hours before an unanswered pending order is cancelled.
 * The default is 48. A configured value below 6 is raised to 6 so a typo cannot cancel fresh orders.
 * An explicit `ttlHours` argument is used as given (tests and callers that already checked it).
 */
export function pendingOrderTtlHours(): number {
  const raw = process.env.PENDING_ORDER_TTL_HOURS;
  if (raw === undefined || raw.trim() === "") return 48;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 48;
  return Math.max(6, n);
}

/**
 * Cancels pending orders the seller never answered, returning their reserved stock.
 * The state machine is unchanged: each row goes through `transitionOrder` as the system actor.
 *
 * Runs:
 *  - at checkout, scoped to the shops in the cart, with `force` (not throttled),
 *  - when a seller opens the web dashboard or the mobile seller list (per shop, at most once a minute),
 *  - from the cron route or `npm run orders:release-stale`, unscoped, with `force`.
 *
 * Each call drains up to {@link SWEEP_MAX_BATCHES} batches. Compare-and-set in `transitionOrder`
 * makes two overlapping sweeps release each order's stock only once.
 */
export async function releaseStaleOrders(opts: { shopIds?: string[]; force?: boolean; ttlHours?: number } = {}): Promise<number> {
  const now = Date.now();
  let shopIds = opts.shopIds?.filter((id) => id.length > 0);
  if (!opts.force) {
    if (!shopIds?.length) {
      if (sweepIsFresh("*", now)) return 0;
      rememberSweep("*", now);
      shopIds = undefined;
    } else {
      const due = shopIds.filter((id) => !sweepIsFresh(id, now));
      if (!due.length) return 0;
      for (const id of due) rememberSweep(id, now);
      shopIds = due;
    }
  } else if (!shopIds?.length) {
    shopIds = undefined;
  }

  const ttl = opts.ttlHours !== undefined && Number.isFinite(opts.ttlHours) && opts.ttlHours > 0 ? opts.ttlHours : pendingOrderTtlHours();
  const cutoff = new Date(now - ttl * 3_600_000);
  const failed: string[] = [];
  let released = 0;

  for (let batch = 0; batch < SWEEP_MAX_BATCHES; batch++) {
    const stale = await db
      .select({ id: orders.id })
      .from(orders)
      .where(
        and(
          eq(orders.status, "pending"),
          lt(orders.createdAt, cutoff),
          shopIds?.length ? inArray(orders.shopId, shopIds) : undefined,
          failed.length ? notInArray(orders.id, failed) : undefined,
        ),
      )
      .orderBy(asc(orders.createdAt), asc(orders.id))
      .limit(SWEEP_BATCH);
    if (!stale.length) break;
    for (const o of stale) {
      const r = await transitionOrder({ orderId: o.id, to: "cancelled", actor: "system", reason: t.orders.expiredReason });
      if (r.ok) released++;
      else failed.push(o.id);
    }
    if (stale.length < SWEEP_BATCH) break;
  }
  return released;
}

/** Per-shop sweep for the web dashboard and the mobile seller API. Failures are logged and do not block the page. */
export async function sweepShop(shopId: string): Promise<number> {
  try {
    return await releaseStaleOrders({ shopIds: [shopId] });
  } catch (e) {
    console.error("releaseStaleOrders failed", e);
    return 0;
  }
}

/** Public order view by tracking code (the code is an unguessable 50-bit secret). */
export async function getOrderByCode(code: string) {
  if (!/^AK-[A-Z0-9]{10}$/.test(code)) return null;
  const [row] = await db
    .select({
      order: orders,
      shopName: shops.name,
      shopSlug: shops.slug,
      shopWhatsapp: shops.whatsapp,
      shopPhone: sql<string | null>`(select phone from users where users.id = ${shops.ownerId})`,
    })
    .from(orders)
    .innerJoin(shops, eq(shops.id, orders.shopId))
    .where(eq(orders.code, code))
    .limit(1);
  if (!row) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, row.order.id)).orderBy(asc(orderItems.id));
  return { ...row, items };
}

type OrderByCode = NonNullable<Awaited<ReturnType<typeof getOrderByCode>>>;

/**
 * Fields a customer may see for a tracking code.
 * Cost price, internal ids, and the shop owner id stay out. Shop contact matches the web order page.
 */
export function toPublicOrder(row: OrderByCode) {
  const o = row.order;
  return {
    order: {
      code: o.code,
      status: o.status,
      createdAt: o.createdAt,
      subtotal: o.subtotal,
      deliveryFee: o.deliveryFee,
      total: o.total,
      rejectReason: o.rejectReason,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      deliveryCity: o.deliveryCity,
      deliveryAddress: o.deliveryAddress,
      note: o.note,
    },
    items: row.items.map((it) => ({
      title: it.title,
      imageUrl: it.imageUrl,
      unitPrice: it.unitPrice,
      quantity: it.quantity,
    })),
    shop: {
      name: row.shopName,
      slug: row.shopSlug,
      whatsapp: row.shopWhatsapp,
      phone: row.shopPhone,
    },
  };
}

export const formatItemCount = (n: number) => `${fmtNum(n)} ${t.orders.itemsCount}`;
