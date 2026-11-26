"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { t } from "@/i18n";
import { getCurrentUser, getMyShop, requireSeller } from "@/lib/auth";
import { fail, zodFail, type FormState } from "@/lib/form-state";
import { isReservedSlug, slugify } from "@/lib/slug";
import { deleteImage } from "@/lib/storage";
import { formToObject, onboardingSchema, shopSettingsSchema } from "@/lib/validation";

async function slugExists(slug: string) {
  const rows = await db.select({ id: schema.shops.id }).from(schema.shops).where(eq(schema.shops.slug, slug)).limit(1);
  return rows.length > 0;
}

export async function createShopAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "seller") return fail(t.v.notAllowed);
  if (await getMyShop(user.id)) redirect("/dashboard");

  const parsed = onboardingSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  const d = parsed.data;

  // The address is optional and never rejected for its format: it is converted, and short/reserved ones get a suffix.
  const typed = d.slug.length >= 3 && !isReservedSlug(d.slug);
  let slug = typed ? d.slug : d.slug ? `${d.slug.slice(0, 32)}-${randomBytes(2).toString("hex")}` : slugify(d.shopName);
  if (isReservedSlug(slug)) slug = `${slug}-${randomBytes(2).toString("hex")}`;
  if (typed) {
    if (await slugExists(slug)) return fail(t.v.slugTaken, fd, { slug: t.v.slugTaken });
  } else {
    while (await slugExists(slug)) slug = `${slug.slice(0, 32)}-${randomBytes(2).toString("hex")}`;
  }

  try {
    await db.transaction(async (tx) => {
      await tx.update(schema.users).set({ name: d.sellerName, avatarUrl: d.avatarUrl }).where(eq(schema.users.id, user.id));
      await tx.insert(schema.sellerProfiles).values({ userId: user.id, city: d.city, neighborhood: d.neighborhood });
      const [shop] = await tx
        .insert(schema.shops)
        .values({
          ownerId: user.id,
          slug,
          name: d.shopName,
          description: d.description,
          city: d.city,
          area: d.neighborhood,
          logoUrl: d.logoUrl,
          coverUrl: d.coverUrl,
          whatsapp: d.whatsapp,
        })
        .returning({ id: schema.shops.id });
      await tx.insert(schema.shopSettings).values({ shopId: shop.id });
    });
  } catch (e) {
    // Unique violation on slug from a concurrent request
    if (String((e as Error)?.message ?? e).includes("shops_slug_uq")) return fail(t.v.slugTaken, fd, { slug: t.v.slugTaken });
    console.error("createShop failed", e);
    return fail(t.common.unknownError, fd);
  }
  redirect("/dashboard?welcome=1");
}

export async function updateShopAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { shop } = await requireSeller();
  const parsed = shopSettingsSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  const d = parsed.data;

  await db.transaction(async (tx) => {
    await tx
      .update(schema.shops)
      .set({
        name: d.shopName,
        description: d.description,
        city: d.city,
        area: d.neighborhood,
        whatsapp: d.whatsapp,
        logoUrl: d.logoUrl,
        coverUrl: d.coverUrl,
      })
      .where(eq(schema.shops.id, shop.id));
    await tx
      .insert(schema.shopSettings)
      .values({
        shopId: shop.id,
        acceptsOrders: d.acceptsOrders,
        deliveryAreas: d.deliveryAreas,
        deliveryFee: d.deliveryFee ?? 0,
        paymentNote: d.paymentNote,
      })
      .onConflictDoUpdate({
        target: schema.shopSettings.shopId,
        set: {
          acceptsOrders: d.acceptsOrders,
          deliveryAreas: d.deliveryAreas,
          deliveryFee: d.deliveryFee ?? 0,
          paymentNote: d.paymentNote,
          updatedAt: new Date(),
        },
      });
  });

  // Remove replaced images from storage (best effort)
  if (shop.logoUrl && shop.logoUrl !== d.logoUrl) void deleteImage(shop.logoUrl);
  if (shop.coverUrl && shop.coverUrl !== d.coverUrl) void deleteImage(shop.coverUrl);

  revalidatePath("/dashboard", "layout");
  revalidatePath(`/shop/${shop.slug}`);
  return { ok: true, message: t.common.updated };
}
