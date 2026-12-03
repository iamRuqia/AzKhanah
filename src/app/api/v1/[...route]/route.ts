import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { getCategories, getProductDetail, getShopBySlug, listProducts, listShops, type ProductSort } from "@/data/catalog";
import { getCustomerForSeller, getDashboardStats, getFinanceSummary, getMyProduct, getOrderCounts, getOrderForSeller, listCustomers, listMyProducts, listOrders } from "@/data/seller";
import { createSession, getCurrentUser, getMyShop } from "@/lib/auth";
import { addDays, isIsoDate, kabulDate } from "@/lib/dates";
import { t } from "@/i18n";
import { passwordMatches } from "@/lib/password";
import { err, ok, readJson, zodErr } from "@/lib/api";
import { toLatinDigits } from "@/lib/format";
import { getOrderByCode, placeOrders, sweepShop, toPublicOrder, transitionOrder } from "@/lib/orders-service";
import { applyProductWrite } from "@/lib/product-edit";
import { checkoutPhoneKey, CHECKOUT_PHONE_LIMIT, CHECKOUT_PHONE_WINDOW_MS, limitByIp, rateLimit } from "@/lib/rate-limit";
import { deleteImage } from "@/lib/storage";
import { checkoutSchema, isUuid, loginSchema, mergeProductPatch, parseProductBody } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Mobile/API surface (v1). One catch-all route keeps the contract in a single readable file.
 *   GET  /api/v1/health
 *   GET  /api/v1/categories
 *   GET  /api/v1/products?q=&category=&sort=latest|popular|price_asc|price_desc&min=&max=&city=&page=
 *   GET  /api/v1/products/:id
 *   GET  /api/v1/shops?q=
 *   GET  /api/v1/shops/:slug            (+ ?page= for its products)
 *   POST /api/v1/orders                 { name, phone, city, address, note?, items:[{productId, quantity}] }
 *   GET  /api/v1/orders/:code
 *   POST /api/v1/auth/login             { phone, password }  → { token, user }   (use as `Authorization: Bearer <token>`)
 *   GET  /api/v1/me
 *
 * Seller endpoints (Bearer token of a seller; every query is scoped to that seller's own shop):
 *   GET  /api/v1/seller/dashboard
 *   GET  /api/v1/seller/orders?status=pending|accepted|processing|completed|rejected|cancelled
 *   GET  /api/v1/seller/orders/:id
 *   POST /api/v1/seller/orders/:id/status          { status: accepted|rejected|processing|completed|cancelled, reason? }
 *   GET  /api/v1/seller/products?q=&availability=available|unavailable
 *   GET  /api/v1/seller/products/:id
 *   POST /api/v1/seller/products                   { title, price, stock, images, description?, costPrice?, categoryId?, available? }
 *   PATCH /api/v1/seller/products/:id              partial update of the same fields. Omitted fields stay, including available.
 *   POST /api/v1/seller/products/:id/availability  { available: boolean }
 *   GET  /api/v1/seller/customers?q=   ·   GET /api/v1/seller/customers/:id
 *   GET  /api/v1/seller/finance?from=YYYY-MM-DD&to=YYYY-MM-DD   (default: today; max 366 days)
 */

const SORTS: ProductSort[] = ["latest", "popular", "price_asc", "price_desc"];
const toInt = (v: string | null) => {
  const n = Number(toLatinDigits(v ?? ""));
  return v && Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
};

type Ctx = { params: Promise<{ route: string[] }> };

const ORDER_STATUSES: OrderStatus[] = ["pending", "accepted", "processing", "completed", "rejected", "cancelled"];
const SELLER_TARGETS: OrderStatus[] = ["accepted", "rejected", "processing", "completed", "cancelled"];

/** Create or edit a product for this seller's shop. `shopId` is never taken from the JSON body. */
async function writeProduct(shopId: string, body: Record<string, unknown>, productId?: string) {
  if (productId && !isUuid(productId)) return err(t.v.notFound, 404);
  const parsed = parseProductBody(body);
  if (!parsed.success) return zodErr(parsed.error);
  const saved = await applyProductWrite({ shopId, productId, data: parsed.data });
  if (!saved.ok) {
    if (saved.error === "category") return err(t.v.required, 422, { categoryId: t.v.required });
    if (saved.error === "stock_basis" || saved.error === "stock_conflict") {
      return err(t.products.stockStale, 409, { stock: t.products.stockStale });
    }
    return err(t.v.notFound, 404);
  }
  saved.removedImages.forEach((url) => void deleteImage(url));
  revalidatePath("/dashboard/products");
  if (productId) revalidatePath(`/product/${productId}`);
  return ok(await getMyProduct(shopId, saved.id), productId ? undefined : { status: 201 });
}

/** Resolves the caller to a seller + their own shop (shop id never comes from the request). */
async function sellerAuth() {
  const user = await getCurrentUser();
  if (!user) return { res: err("Unauthorized", 401) };
  if (user.role !== "seller") return { res: err("Forbidden", 403) };
  const shop = await getMyShop(user.id);
  if (!shop) return { res: err("Shop not created yet", 409) };
  return { user, shop };
}

export async function GET(req: Request, ctx: Ctx) {
  const [a, b, c] = (await ctx.params).route;
  const sp = new URL(req.url).searchParams;

  if (a === "health") return ok({ status: "up", time: new Date().toISOString() });
  if (a === "categories") return ok(await getCategories({ withCounts: true }));

  if (a === "products" && !b) {
    const sort = SORTS.includes(sp.get("sort") as ProductSort) ? (sp.get("sort") as ProductSort) : "latest";
    const res = await listProducts({
      q: sp.get("q") ?? undefined,
      category: sp.get("category") ?? undefined,
      city: sp.get("city") ?? undefined,
      sort,
      min: toInt(sp.get("min")),
      max: toInt(sp.get("max")),
      page: toInt(sp.get("page")) ?? 1,
      pageSize: Math.min(toInt(sp.get("pageSize")) ?? 12, 48),
    });
    return ok(res);
  }
  if (a === "products" && b) {
    if (!isUuid(b)) return err("Not found", 404);
    const p = await getProductDetail(b);
    return p ? ok(p) : err("Not found", 404);
  }

  if (a === "shops" && !b) return ok(await listShops({ q: sp.get("q") ?? undefined, limit: 48 }));
  if (a === "shops" && b) {
    const shop = await getShopBySlug(b);
    if (!shop) return err("Not found", 404);
    const products = await listProducts({ shopId: shop.id, page: toInt(sp.get("page")) ?? 1, pageSize: 24 });
    return ok({ shop, products });
  }

  if (a === "orders" && b) {
    if (!(await limitByIp("api-order-lookup", 30, 10 * 60_000)).ok) return err("Too many requests", 429);
    const o = await getOrderByCode(b.toUpperCase());
    return o ? ok(toPublicOrder(o)) : err("Not found", 404);
  }

  if (a === "me") {
    const user = await getCurrentUser();
    if (!user) return err("Unauthorized", 401);
    const [shop] = await db.select().from(schema.shops).where(eq(schema.shops.ownerId, user.id)).limit(1);
    return ok({ user: { id: user.id, name: user.name, phone: user.phone, role: user.role }, shop: shop ?? null });
  }

  if (a === "seller") {
    const auth = await sellerAuth();
    if ("res" in auth) return auth.res;
    const { shop } = auth;

    if (b === "dashboard") {
      await sweepShop(shop.id);
      return ok(await getDashboardStats(shop.id));
    }

    if (b === "orders" && !c) {
      await sweepShop(shop.id);
      const st = sp.get("status") as OrderStatus | null;
      if (st && !ORDER_STATUSES.includes(st)) return err("Invalid status", 422);
      const [orders, counts] = await Promise.all([listOrders(shop.id, st ?? undefined), getOrderCounts(shop.id)]);
      return ok({ orders, counts });
    }
    if (b === "orders" && c) {
      if (!isUuid(c)) return err("Not found", 404);
      const o = await getOrderForSeller(shop.id, c);
      return o ? ok(o) : err("Not found", 404);
    }

    if (b === "products" && !c) {
      const av = sp.get("availability");
      return ok(await listMyProducts(shop.id, { q: sp.get("q") ?? undefined, availability: av === "available" || av === "unavailable" ? av : undefined }));
    }
    if (b === "products" && c) {
      if (!isUuid(c)) return err("Not found", 404);
      const p = await getMyProduct(shop.id, c);
      return p ? ok(p) : err("Not found", 404);
    }

    if (b === "customers" && !c) return ok(await listCustomers(shop.id, sp.get("q") ?? undefined));
    if (b === "customers" && c) {
      if (!isUuid(c)) return err("Not found", 404);
      const x = await getCustomerForSeller(shop.id, c);
      return x ? ok(x) : err("Not found", 404);
    }

    if (b === "finance") {
      const today = kabulDate();
      const from = sp.get("from") ?? today;
      const to = sp.get("to") ?? from;
      if (!isIsoDate(from) || !isIsoDate(to) || to < from || to > addDays(from, 366)) return err("Invalid date range", 422);
      return ok(await getFinanceSummary(shop.id, from, to));
    }
  }

  return err("Not found", 404);
}

export async function POST(req: Request, ctx: Ctx) {
  const [a, b, c, d] = (await ctx.params).route;
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return err("Content-Type must be application/json", 415);
  const body = await readJson(req);
  if (!body) return err("Invalid JSON body", 400);

  if (a === "orders" && !b) {
    if (!(await limitByIp("api-checkout", 10, 10 * 60_000)).ok) return err("Too many requests", 429);
    const parsed = checkoutSchema.safeParse({ ...body, items: JSON.stringify(body.items ?? []) });
    if (!parsed.success) return zodErr(parsed.error);
    if (!(await rateLimit(checkoutPhoneKey(parsed.data.phone), CHECKOUT_PHONE_LIMIT, CHECKOUT_PHONE_WINDOW_MS)).ok) {
      return err("Too many requests", 429);
    }
    const res = await placeOrders(parsed.data);
    return res.ok ? ok({ orders: res.orders }, { status: 201 }) : err(res.error, 409);
  }

  if (a === "auth" && b === "login") {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return zodErr(parsed.error);
    const { phone, password } = parsed.data;
    if (!(await limitByIp("api-login", 30, 10 * 60_000)).ok || !(await rateLimit(`login:${phone}`, 8, 10 * 60_000)).ok) {
      return err("Too many requests", 429);
    }
    const [user] = await db.select().from(schema.users).where(eq(schema.users.phone, phone)).limit(1);
    const valid = await passwordMatches(password, user?.passwordHash);
    if (!user || !valid) return err("Invalid phone or password", 401);
    if (user.status !== "active") return err("Account suspended", 403);
    const { token, expiresAt } = await createSession(user.id);
    return ok({ token, expiresAt, user: { id: user.id, name: user.name, phone: user.phone, role: user.role } });
  }

  if (a === "seller") {
    const auth = await sellerAuth();
    if ("res" in auth) return auth.res;
    const { shop } = auth;

    if (b === "products" && !c) return writeProduct(shop.id, body);

    if (b === "orders" && c && d === "status") {
      if (!isUuid(c)) return err("Not found", 404);
      const status = body.status as OrderStatus;
      if (!SELLER_TARGETS.includes(status)) return err("Invalid status", 422);
      const reason = typeof body.reason === "string" ? body.reason.slice(0, 200) : null;
      const r = await transitionOrder({ orderId: c, to: status, actor: "seller", shopId: shop.id, reason });
      return r.ok ? ok({ updated: true }) : err(r.error, 409);
    }

    if (b === "products" && c && d === "availability") {
      if (!isUuid(c) || typeof body.available !== "boolean") return err("Invalid input", 422);
      const upd = await db
        .update(schema.products)
        .set({ available: body.available, updatedAt: new Date() })
        .where(and(eq(schema.products.id, c), eq(schema.products.shopId, shop.id)))
        .returning({ id: schema.products.id });
      return upd.length ? ok({ updated: true }) : err("Not found", 404);
    }
  }

  return err("Not found", 404);
}

export async function PATCH(req: Request, ctx: Ctx) {
  const [a, b, c, d] = (await ctx.params).route;
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return err("Content-Type must be application/json", 415);
  const body = await readJson(req);
  if (!body) return err("Invalid JSON body", 400);
  if (a === "seller" && b === "products" && c && !d) {
    const auth = await sellerAuth();
    if ("res" in auth) return auth.res;
    if (!isUuid(c)) return err(t.v.notFound, 404);
    const current = await getMyProduct(auth.shop.id, c);
    if (!current) return err(t.v.notFound, 404);
    return writeProduct(
      auth.shop.id,
      mergeProductPatch(
        {
          title: current.product.title,
          description: current.product.description,
          price: current.product.price,
          costPrice: current.product.costPrice,
          stock: current.product.stock,
          categoryId: current.product.categoryId,
          available: current.product.available,
          images: current.images,
        },
        body,
      ),
      c,
    );
  }
  return err("Not found", 404);
}
