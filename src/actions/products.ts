"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { fail, zodFail, type FormState } from "@/lib/form-state";
import { applyProductWrite } from "@/lib/product-edit";
import { deleteImage } from "@/lib/storage";
import { formToObject, isUuid, productSchema } from "@/lib/validation";

const { products, productImages } = schema;

function productWriteError(error: "category" | "stock_basis" | "stock_conflict" | "not_found", fd?: FormData): FormState {
  if (error === "category") return fail(t.v.required, fd, { categoryId: t.v.required });
  if (error === "stock_basis" || error === "stock_conflict") return fail(t.products.stockStale, fd, { stock: t.products.stockStale });
  return fail(t.v.notFound, fd);
}

export async function createProductAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { shop } = await requireSeller();
  const parsed = productSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);

  const saved = await applyProductWrite({ shopId: shop.id, data: parsed.data });
  if (!saved.ok) return productWriteError(saved.error, fd);
  revalidatePath("/dashboard/products");
  redirect("/dashboard/products?saved=1");
}

export async function updateProductAction(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const { shop } = await requireSeller();
  if (!isUuid(id)) return fail(t.v.notFound);
  const parsed = productSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);

  const saved = await applyProductWrite({ shopId: shop.id, productId: id, data: parsed.data });
  if (!saved.ok) return productWriteError(saved.error, fd);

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
