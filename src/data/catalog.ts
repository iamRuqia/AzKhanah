import { and, asc, desc, eq, ilike, inArray, notInArray, gte, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { likeEscape } from "@/lib/validation";
import { normalizeText, toLatinDigits } from "@/lib/format";

const { products, productImages, shops, shopSettings, categories } = schema;

export type ProductCardData = {
  id: string;
  title: string;
  price: number;
  stock: number;
  available: boolean;
  soldCount: number;
  image: string | null;
  shopId: string;
  shopName: string;
  shopSlug: string;
  city: string;
  categoryName: string | null;
  deliveryFee: number;
  acceptsOrders: boolean;
};

const firstImage = sql<string | null>`(select ${productImages.url} from ${productImages} where ${productImages.productId} = ${products.id} order by ${productImages.position} asc, ${productImages.id} asc limit 1)`;

const cardSelect = {
  id: products.id,
  title: products.title,
  price: products.price,
  stock: products.stock,
  available: products.available,
  soldCount: products.soldCount,
  image: firstImage,
  shopId: shops.id,
  shopName: shops.name,
  shopSlug: shops.slug,
  city: shops.city,
  categoryName: categories.nameFa,
  deliveryFee: sql<number>`coalesce(${shopSettings.deliveryFee}, 0)`.mapWith(Number),
  acceptsOrders: sql<boolean>`coalesce(${shopSettings.acceptsOrders}, true)`,
};

/** Everything a visitor is allowed to see: active shop, not moderated, owner-published. */
const publicProduct = () =>
  and(eq(products.status, "active"), eq(products.available, true), eq(shops.status, "active"));

function cardsQuery() {
  return db
    .select(cardSelect)
    .from(products)
    .innerJoin(shops, eq(shops.id, products.shopId))
    .leftJoin(shopSettings, eq(shopSettings.shopId, shops.id))
    .leftJoin(categories, eq(categories.id, products.categoryId));
}

/* ───── Categories ───── */
export async function getCategories(opts: { withCounts?: boolean; includeInactive?: boolean } = {}) {
  const rows = await db
    .select({
      id: categories.id,
      slug: categories.slug,
      nameFa: categories.nameFa,
      icon: categories.icon,
      active: categories.active,
      sortOrder: categories.sortOrder,
      count: sql<number>`(select count(*) from ${products} p join ${shops} s on s.id = p.shop_id where p.category_id = ${sql.raw('"categories"."id"')} and p.status = 'active' and p.available = true and s.status = 'active')`.mapWith(
        Number,
      ),
    })
    .from(categories)
    .where(opts.includeInactive ? undefined : eq(categories.active, true))
    .orderBy(asc(categories.sortOrder), asc(categories.nameFa));
  return opts.withCounts ? rows : rows.map((r) => ({ ...r, count: 0 }));
}

/* ───── Product listing (marketplace) ───── */
export type ProductSort = "latest" | "popular" | "price_asc" | "price_desc";
export type ListParams = {
  q?: string;
  category?: string; // slug
  sort?: ProductSort;
  min?: number;
  max?: number;
  city?: string;
  shopId?: string;
  page?: number;
  pageSize?: number;
};

export async function listProducts(p: ListParams) {
  const pageSize = Math.min(Math.max(p.pageSize ?? 12, 1), 48);
  const page = Math.max(p.page ?? 1, 1);

  const conds: (SQL | undefined)[] = [publicProduct()];
  if (p.shopId) conds.push(eq(products.shopId, p.shopId));
  if (p.city) conds.push(eq(shops.city, p.city));
  if (p.min !== undefined) conds.push(gte(products.price, p.min));
  if (p.max !== undefined) conds.push(lte(products.price, p.max));
  if (p.category) {
    conds.push(
      inArray(
        products.categoryId,
        db.select({ id: categories.id }).from(categories).where(eq(categories.slug, p.category)),
      ),
    );
  }
  const terms = normalizeText(toLatinDigits(p.q ?? "")).split(/\s+/).filter(Boolean).slice(0, 5);
  for (const term of terms) {
    const like = `%${likeEscape(term)}%`;
    conds.push(
      or(
        ilike(products.title, like),
        ilike(products.description, like),
        ilike(shops.name, like),
        ilike(categories.nameFa, like),
      ),
    );
  }
  const where = and(...conds);

  const order = {
    latest: [desc(products.createdAt)],
    popular: [desc(sql`${products.soldCount} * 5 + ${products.viewCount}`), desc(products.createdAt)],
    price_asc: [asc(products.price), desc(products.createdAt)],
    price_desc: [desc(products.price), desc(products.createdAt)],
  }[p.sort ?? "latest"];

  const [items, totalRow] = await Promise.all([
    cardsQuery()
      .where(where)
      .orderBy(...order)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(products)
      .innerJoin(shops, eq(shops.id, products.shopId))
      .leftJoin(categories, eq(categories.id, products.categoryId))
      .where(where),
  ]);
  const total = totalRow[0]?.n ?? 0;
  return { items, total, page, pageSize, hasMore: page * pageSize < total };
}

/* ───── Single product ───── */
export async function getProductDetail(id: string) {
  const rows = await db
    .select({
      ...cardSelect,
      description: products.description,
      status: products.status,
      categoryId: products.categoryId,
      categorySlug: categories.slug,
      createdAt: products.createdAt,
      shopStatus: shops.status,
      shopDescription: shops.description,
      shopLogo: shops.logoUrl,
      shopWhatsapp: shops.whatsapp,
      shopArea: shops.area,
      paymentNote: shopSettings.paymentNote,
      deliveryAreas: shopSettings.deliveryAreas,
    })
    .from(products)
    .innerJoin(shops, eq(shops.id, products.shopId))
    .leftJoin(shopSettings, eq(shopSettings.shopId, shops.id))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(eq(products.id, id))
    .limit(1);
  const row = rows[0];
  // Moderated products and suspended shops are invisible to the public.
  if (!row || row.status !== "active" || row.shopStatus !== "active") return null;
  const images = await db
    .select({ url: productImages.url })
    .from(productImages)
    .where(eq(productImages.productId, id))
    .orderBy(asc(productImages.position), asc(productImages.id));
  return { ...row, images: images.map((i) => i.url) };
}

export async function getRelatedProducts(productId: string, categoryId: string | null, shopId: string, limit = 4) {
  const base = and(publicProduct(), ne(products.id, productId));
  const sameCategory = categoryId
    ? await cardsQuery().where(and(base, eq(products.categoryId, categoryId))).orderBy(desc(products.soldCount), desc(products.createdAt)).limit(limit)
    : [];
  if (sameCategory.length >= limit) return sameCategory;
  const fill = await cardsQuery()
    .where(and(base, eq(products.shopId, shopId), sameCategory.length ? notInArray(products.id, sameCategory.map((s) => s.id)) : undefined))
    .orderBy(desc(products.createdAt))
    .limit(limit - sameCategory.length);
  return [...sameCategory, ...fill];
}

/** Counts a view only for a listing a customer can actually open. */
export async function bumpProductView(id: string): Promise<boolean> {
  const upd = await db
    .update(products)
    .set({ viewCount: sql`${products.viewCount} + 1` })
    .where(
      and(
        eq(products.id, id),
        eq(products.status, "active"),
        eq(products.available, true),
        sql`exists (select 1 from ${shops} where ${shops.id} = ${products.shopId} and ${shops.status} = 'active')`,
      ),
    )
    .returning({ id: products.id });
  return upd.length > 0;
}

/* ───── Shops ───── */
export type ShopCardData = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  city: string;
  area: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  productCount: number;
};

const productCountSql = sql<number>`(select count(*) from ${products} p where p.shop_id = ${sql.raw('"shops"."id"')} and p.status = 'active' and p.available = true)`.mapWith(Number);

const shopCardSelect = {
  id: shops.id,
  slug: shops.slug,
  name: shops.name,
  description: shops.description,
  city: shops.city,
  area: shops.area,
  logoUrl: shops.logoUrl,
  coverUrl: shops.coverUrl,
  productCount: productCountSql,
};

export async function listShops(opts: { q?: string; city?: string; limit?: number; withProductsOnly?: boolean } = {}) {
  const conds: (SQL | undefined)[] = [eq(shops.status, "active")];
  if (opts.city) conds.push(eq(shops.city, opts.city));
  for (const term of normalizeText(opts.q ?? "").split(/\s+/).filter(Boolean).slice(0, 4)) {
    const like = `%${likeEscape(term)}%`;
    conds.push(or(ilike(shops.name, like), ilike(shops.description, like), ilike(shops.area, like)));
  }
  if (opts.withProductsOnly) conds.push(sql`${productCountSql} > 0`);
  return db
    .select(shopCardSelect)
    .from(shops)
    .where(and(...conds))
    .orderBy(desc(productCountSql), desc(shops.createdAt))
    .limit(Math.min(opts.limit ?? 24, 60)) as Promise<ShopCardData[]>;
}

export async function getShopBySlug(slug: string) {
  const rows = await db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      description: shops.description,
      city: shops.city,
      area: shops.area,
      logoUrl: shops.logoUrl,
      coverUrl: shops.coverUrl,
      whatsapp: shops.whatsapp,
      status: shops.status,
      createdAt: shops.createdAt,
      acceptsOrders: sql<boolean>`coalesce(${shopSettings.acceptsOrders}, true)`,
      deliveryAreas: shopSettings.deliveryAreas,
      deliveryFee: sql<number>`coalesce(${shopSettings.deliveryFee}, 0)`.mapWith(Number),
      paymentNote: shopSettings.paymentNote,
      productCount: productCountSql,
    })
    .from(shops)
    .leftJoin(shopSettings, eq(shopSettings.shopId, shops.id))
    .where(eq(shops.slug, slug))
    .limit(1);
  const shop = rows[0];
  return shop && shop.status === "active" ? shop : null;
}

/** Landing page bundle — one call, three light queries. */
export async function getLandingData() {
  const [cats, featuredShops, latest] = await Promise.all([
    getCategories({ withCounts: true }),
    listShops({ limit: 6, withProductsOnly: true }),
    listProducts({ sort: "latest", pageSize: 8 }),
  ]);
  return { categories: cats, shops: featuredShops, products: latest.items };
}

/** Fresh price/stock/availability for cart lines (the cart in localStorage is only a display snapshot). */
export async function getCartSnapshot(ids: string[]) {
  if (!ids.length) return [];
  return cardsQuery().where(and(inArray(products.id, ids.slice(0, 60)), eq(products.status, "active"), eq(shops.status, "active")));
}
