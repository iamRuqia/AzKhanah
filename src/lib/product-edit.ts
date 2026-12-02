import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";

const { products, productImages, categories } = schema;

/**
 * Thrown inside the edit transaction so a stale stock write rolls back the
 * title, price, and image changes that were staged in the same transaction.
 */
export class StockConflictError extends Error {
  constructor() {
    super("STOCK_CONFLICT");
    this.name = "StockConflictError";
  }
}

export type ProductInput = {
  categoryId: string | null;
  title: string;
  description: string | null;
  price: number;
  costPrice: number | null;
  /** Available units the seller wants after this save. */
  stock: number;
  /**
   * Available units the seller last read.
   * Null on create. On edit, checkout may have reserved stock since that read.
   * Writing `stock` blindly would erase those reservations.
   */
  stockBasis: number | null;
  available: boolean;
  images: string[];
};

export type ProductEdit = ProductInput & { stockBasis: number };

export type SaveProductEditResult =
  | { ok: true; removedImages: string[] }
  | { ok: false; error: "not_found" | "stock_conflict" };

/** True when the category is missing (allowed) or is an active category id. */
export async function isActiveCategory(id: string | null): Promise<boolean> {
  if (!id) return true;
  const rows = await db.select({ id: categories.id }).from(categories).where(and(eq(categories.id, id), eq(categories.active, true))).limit(1);
  return rows.length > 0;
}

/** Inserts one product for `shopId`. The shop id is the caller's, never a field from the client. */
export async function createProduct(args: { shopId: string; data: ProductInput }): Promise<{ id: string }> {
  const { shopId, data } = args;
  return db.transaction(async (tx) => {
    const [p] = await tx
      .insert(products)
      .values({
        shopId,
        categoryId: data.categoryId,
        title: data.title,
        description: data.description,
        price: data.price,
        costPrice: data.costPrice,
        stock: data.stock,
        available: data.available,
      })
      .returning({ id: products.id });
    if (data.images.length) {
      await tx.insert(productImages).values(data.images.map((url, position) => ({ productId: p.id, url, position })));
    }
    return { id: p.id };
  });
}

export type ProductWriteResult =
  | { ok: true; id: string; removedImages: string[] }
  | { ok: false; error: "category" | "stock_basis" | "stock_conflict" | "not_found" };

/**
 * Create (`productId` omitted) or edit one product for `shopId`.
 * The web form and the mobile API both call this, so stock and category rules stay the same.
 */
export async function applyProductWrite(args: {
  shopId: string;
  productId?: string;
  data: ProductInput;
}): Promise<ProductWriteResult> {
  if (!(await isActiveCategory(args.data.categoryId))) return { ok: false, error: "category" };
  if (!args.productId) {
    const created = await createProduct(args);
    return { ok: true, id: created.id, removedImages: [] };
  }
  if (args.data.stockBasis === null) return { ok: false, error: "stock_basis" };
  const saved = await saveProductEdit({
    shopId: args.shopId,
    productId: args.productId,
    data: { ...args.data, stockBasis: args.data.stockBasis },
  });
  if (!saved.ok) return saved;
  return { ok: true, id: args.productId, removedImages: saved.removedImages };
}

/**
 * Updates one product owned by `shopId`.
 *
 * Stock is compare-and-set against `stockBasis`:
 *  - the seller left the field alone (`stock === stockBasis`) → the column is not written,
 *    so a reservation that landed after the page opened stays reserved;
 *  - the seller changed the field → the new number is stored only if the row still
 *    has `stockBasis`. Otherwise the whole save is rejected and nothing changes.
 */
export async function saveProductEdit(args: {
  shopId: string;
  productId: string;
  data: ProductEdit;
}): Promise<SaveProductEditResult> {
  const { shopId, productId, data } = args;
  const removed: string[] = [];

  try {
    const found = await db.transaction(async (tx) => {
      const upd = await tx
        .update(products)
        .set({
          categoryId: data.categoryId,
          title: data.title,
          description: data.description,
          price: data.price,
          costPrice: data.costPrice,
          available: data.available,
          updatedAt: new Date(),
        })
        .where(and(eq(products.id, productId), eq(products.shopId, shopId)))
        .returning({ id: products.id });
      if (!upd.length) return false;

      if (data.stock !== data.stockBasis) {
        const stockUpd = await tx
          .update(products)
          .set({ stock: data.stock, updatedAt: new Date() })
          .where(and(eq(products.id, productId), eq(products.shopId, shopId), eq(products.stock, data.stockBasis)))
          .returning({ id: products.id });
        if (!stockUpd.length) throw new StockConflictError();
      }

      const old = await tx.select({ url: productImages.url }).from(productImages).where(eq(productImages.productId, productId));
      removed.push(...old.map((o) => o.url).filter((u) => !data.images.includes(u)));
      await tx.delete(productImages).where(eq(productImages.productId, productId));
      if (data.images.length) {
        await tx.insert(productImages).values(data.images.map((url, position) => ({ productId, url, position })));
      }
      return true;
    });

    if (!found) return { ok: false, error: "not_found" };
    return { ok: true, removedImages: removed };
  } catch (e) {
    if (e instanceof StockConflictError) return { ok: false, error: "stock_conflict" };
    throw e;
  }
}
