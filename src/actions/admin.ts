"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { t } from "@/i18n";
import { destroyUserSessions, hashPassword, requireAdmin } from "@/lib/auth";
import { makeTempPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { fail, zodFail, type FormState } from "@/lib/form-state";
import { slugify } from "@/lib/slug";
import { categorySchema, formToObject, isUuid } from "@/lib/validation";

/**
 * Every admin action starts with requireAdmin() — checked on the server for each call,
 * so hiding buttons in the UI is never the only protection.
 */

export async function setUserStatusAction(userId: string, status: "active" | "suspended"): Promise<void> {
  const admin = await requireAdmin();
  if (!isUuid(userId) || userId === admin.id) return;
  await db.transaction(async (tx) => {
    await tx.update(schema.users).set({ status }).where(eq(schema.users.id, userId));
    // A suspended seller's shop disappears from the marketplace; reactivating brings it back.
    await tx.update(schema.shops).set({ status }).where(eq(schema.shops.ownerId, userId));
  });
  if (status === "suspended") await destroyUserSessions(userId); // sign them out everywhere
  revalidatePath("/admin", "layout");
}

/**
 * Admin-initiated password reset for locked-out sellers (there is no SMS/email recovery yet).
 * Generates a random temporary password, shows it ONCE to the admin, signs the user out everywhere.
 * Admin accounts cannot be reset this way (so one compromised admin cannot take over another).
 */
export async function resetUserPasswordAction(userId: string, _prev: FormState, _fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  if (!(await rateLimit(`admin-reset:${admin.id}`, 20, 60 * 60_000)).ok) return fail(t.v.tooMany);
  if (!isUuid(userId) || userId === admin.id) return fail(t.admin.resetFailed);

  const [target] = await db.select({ id: schema.users.id, role: schema.users.role }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  if (!target || target.role === "admin") return fail(t.admin.resetFailed);

  const temp = makeTempPassword();
  await db.update(schema.users).set({ passwordHash: await hashPassword(temp) }).where(eq(schema.users.id, userId));
  await destroyUserSessions(userId);
  return { ok: true, message: t.admin.resetDone, data: { password: temp } };
}

export async function setShopStatusAction(shopId: string, status: "active" | "suspended"): Promise<void> {
  await requireAdmin();
  if (!isUuid(shopId)) return;
  await db.update(schema.shops).set({ status }).where(eq(schema.shops.id, shopId));
  revalidatePath("/admin", "layout");
}

export async function createCategoryAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = categorySchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  const d = parsed.data;
  const slug = d.slug.length >= 2 ? d.slug : slugify(d.nameFa);
  const dup = await db.select({ id: schema.categories.id }).from(schema.categories).where(eq(schema.categories.slug, slug)).limit(1);
  if (dup.length) return fail(t.admin.categoryExists, fd, { slug: t.admin.categoryExists });
  await db.insert(schema.categories).values({ slug, nameFa: d.nameFa, icon: d.icon, sortOrder: d.sortOrder ?? 50 });
  revalidatePath("/admin/categories");
  return { ok: true, message: t.common.created };
}

export async function updateCategoryAction(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  if (!isUuid(id)) return fail(t.v.notFound);
  const parsed = categorySchema.omit({ slug: true }).safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  await db
    .update(schema.categories)
    .set({ nameFa: parsed.data.nameFa, icon: parsed.data.icon, sortOrder: parsed.data.sortOrder ?? 50 })
    .where(eq(schema.categories.id, id));
  revalidatePath("/admin/categories");
  return { ok: true, message: t.common.updated };
}

export async function toggleCategoryAction(id: string, active: boolean): Promise<void> {
  await requireAdmin();
  if (!isUuid(id)) return;
  await db.update(schema.categories).set({ active }).where(eq(schema.categories.id, id));
  revalidatePath("/admin/categories");
}

/** Moderate a report: dismiss it, mark resolved, or hide the reported product from the marketplace. */
export async function moderateReportAction(reportId: string, action: "dismiss" | "resolve" | "hide" | "unhide"): Promise<void> {
  await requireAdmin();
  if (!isUuid(reportId)) return;
  const [rep] = await db.select().from(schema.reports).where(eq(schema.reports.id, reportId)).limit(1);
  if (!rep) return;
  await db.transaction(async (tx) => {
    if (action === "hide") await tx.update(schema.products).set({ status: "hidden" }).where(eq(schema.products.id, rep.productId));
    if (action === "unhide") await tx.update(schema.products).set({ status: "active" }).where(eq(schema.products.id, rep.productId));
    if (action !== "unhide") {
      await tx
        .update(schema.reports)
        .set({ status: action === "dismiss" ? "dismissed" : "resolved", resolvedAt: new Date() })
        .where(eq(schema.reports.id, reportId));
    }
  });
  revalidatePath("/admin", "layout");
}
