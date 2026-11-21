import { and, asc, eq, inArray, sql } from "drizzle-orm";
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
  actor: "seller" | "customer";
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

      const allowed = actor === "seller" ? SELLER_TRANSITIONS[order.status] : order.status === "pending" ? (["cancelled"] as OrderStatus[]) : [];
      if (!allowed.includes(to)) throw new OrderError(t.orders.invalidTransition);

      // Compare-and-set on the current status guards against double clicks / races.
      const upd = await tx
        .update(orders)
        .set({
          status: to,
          updatedAt: new Date(),
          completedAt: to === "completed" ? new Date() : undefined,
          rejectReason: to === "rejected" ? (reason ?? null) : undefined,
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

export const formatItemCount = (n: number) => `${fmtNum(n)} ${t.orders.itemsCount}`;
