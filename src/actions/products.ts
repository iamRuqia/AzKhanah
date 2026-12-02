"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { fail, zodFail, type FormState } from "@/lib/form-state";
import { saveProductEdit } from "@/lib/product-edit";
import { deleteImage } from "@/lib/storage";
import { formToObject, isUuid, productSchema } from "@/lib/validation";

const { products, productImages, categories } = schema;

async function validCategory(id: string | null): Promise<boolean> {
  if (!id) return true;
  const rows = await db.select({ id: categories.id }).from(categories).where(and(eq(categories.id, id), eq(categories.active, true))).limit(1);
  return rows.length > 0;
}

export async function createProductAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { shop } = await requireSeller();
  const parsed = productSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  const d = parsed.data;
  if (!(await validCategory(d.categoryId))) return fail(t.v.required, fd, { categoryId: t.v.required });

  await db.transaction(async (tx) => {
    const [p] = await tx
      .insert(products)
      .values({
        shopId: shop.id,
        categoryId: d.categoryId,
        title: d.title,
        description: d.description,
        price: d.price,
        costPrice: d.costPrice,
        stock: d.stock,
        available: d.available,
      })
      .returning({ id: products.id });
    if (d.images.length) {
      await tx.insert(productImages).values(d.images.map((url, position) => ({ productId: p.id, url, position })));
    }
  });
  revalidatePath("/dashboard/products");
  redirect("/dashboard/products?saved=1");
}

export async function updateProductAction(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const { shop } = await requireSeller();
  if (!isUuid(id)) return fail(t.v.notFound);
  const parsed = productSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  const d = parsed.data;
  if (!(await validCategory(d.categoryId))) return fail(t.v.required, fd, { categoryId: t.v.required });

  // The edit form must send the stock it displayed. Without that snapshot we cannot
  // tell "leave stock alone" from "set a new number", and a blind write oversells.
  if (d.stockBasis === null) return fail(t.products.stockStale, fd, { stock: t.products.stockStale });

  const saved = await saveProductEdit({
    shopId: shop.id,
    productId: id,
    data: { ...d, stockBasis: d.stockBasis },
  });
  if (!saved.ok) {
    return saved.error === "stock_conflict"
      ? fail(t.products.stockStale, fd, { stock: t.products.stockStale })
      : fail(t.v.notFound);
  }

  saved.removedImages.forEach((u) => void deleteImage(u));
  revalidatePath("/dashboard/products");
  revalidatePath(`/product/${id}`);
  redirect("/dashboard/products?saved=1");
}

export async function deleteProductAction(id: string): Promise<void> {
  const { shop } = await requireSeller();
  if (!isUuid(id)) return;
  const imgs = await db
    .select({ url: productImages.url })
    .from(productImages)
    .innerJoin(products, eq(products.id, productImages.productId))
    .where(and(eq(products.id, id), eq(products.shopId, shop.id)));
  const del = await db.delete(products).where(and(eq(products.id, id), eq(products.shopId, shop.id))).returning({ id: products.id });
  if (del.length) imgs.forEach((i) => void deleteImage(i.url));
  revalidatePath("/dashboard/products");
}

export async function toggleAvailabilityAction(id: string, available: boolean): Promise<void> {
  const { shop } = await requireSeller();
  if (!isUuid(id)) return;
  await db
    .update(products)
    .set({ available, updatedAt: new Date() })
    .where(and(eq(products.id, id), eq(products.shopId, shop.id)));
  revalidatePath("/dashboard/products");
  revalidatePath(`/product/${id}`);
}
