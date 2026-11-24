"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { zodFail, type FormState } from "@/lib/form-state";
import { expenseSchema, formToObject, isUuid, manualSaleSchema } from "@/lib/validation";

export async function addExpenseAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { shop } = await requireSeller();
  const parsed = expenseSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  const d = parsed.data;
  await db.insert(schema.expenses).values({ shopId: shop.id, category: d.category, amount: d.amount, note: d.note, spentOn: d.spentOn });
  revalidatePath("/dashboard", "layout");
  // Clear the form (no `values` echoed) and confirm
  return { ok: true, message: t.common.created };
}

export async function deleteExpenseAction(id: string): Promise<void> {
  const { shop } = await requireSeller();
  if (!isUuid(id)) return;
  await db.delete(schema.expenses).where(and(eq(schema.expenses.id, id), eq(schema.expenses.shopId, shop.id)));
  revalidatePath("/dashboard", "layout");
}

/** A sale made outside the app (WhatsApp, in person). Counted in income, cost of goods and profit. */
export async function addManualSaleAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { shop } = await requireSeller();
  const parsed = manualSaleSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  const d = parsed.data;
  await db.insert(schema.manualSales).values({ shopId: shop.id, amount: d.amount, cost: d.cost ?? 0, note: d.note, soldOn: d.soldOn });
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: t.common.created };
}

export async function deleteManualSaleAction(id: string): Promise<void> {
  const { shop } = await requireSeller();
  if (!isUuid(id)) return;
  await db.delete(schema.manualSales).where(and(eq(schema.manualSales.id, id), eq(schema.manualSales.shopId, shop.id)));
  revalidatePath("/dashboard", "layout");
}
