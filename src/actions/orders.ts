"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { fail, zodFail, type FormState } from "@/lib/form-state";
import { checkoutPhoneKey, CHECKOUT_PHONE_LIMIT, CHECKOUT_PHONE_WINDOW_MS, limitByIp, rateLimit } from "@/lib/rate-limit";
import { placeOrders, transitionOrder } from "@/lib/orders-service";
import { checkoutSchema, formToObject, isUuid, optionalText } from "@/lib/validation";

/** Customer checkout. Guests may order (no account needed — fits cash-on-delivery habits). */
export async function checkoutAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await limitByIp("checkout", 10, 10 * 60_000)).ok) return fail(t.v.tooMany, fd);
  const parsed = checkoutSchema.safeParse(formToObject(fd));
  if (!parsed.success) {
    const err = zodFail(parsed.error, fd);
    // items errors belong to the whole form
    if (err.fieldErrors?.items) err.error = err.fieldErrors.items;
    return err;
  }
  if (!(await rateLimit(checkoutPhoneKey(parsed.data.phone), CHECKOUT_PHONE_LIMIT, CHECKOUT_PHONE_WINDOW_MS)).ok) return fail(t.v.tooMany, fd);

  const res = await placeOrders(parsed.data);
  if (!res.ok) return fail(res.error, fd);
  redirect(`/order/done?codes=${res.orders.map((o) => o.code).join(",")}`);
}

const SELLER_STATUSES: OrderStatus[] = ["accepted", "rejected", "processing", "completed", "cancelled"];

/** Seller moves an order along the workflow. Bound as: updateOrderStatusAction.bind(null, id, "accepted"). */
export async function updateOrderStatusAction(orderId: string, to: OrderStatus, fd?: FormData): Promise<void> {
  const { shop } = await requireSeller();
  if (!isUuid(orderId) || !SELLER_STATUSES.includes(to)) {
    redirect("/dashboard/orders?err=invalid");
  }
  const reason = to === "rejected" && fd ? optionalText(200).safeParse(fd.get("reason")?.toString() ?? "") : null;
  const res = await transitionOrder({
    orderId,
    to,
    actor: "seller",
    shopId: shop.id, // scopes the order to the signed-in seller's own shop
    reason: reason?.success ? reason.data : null,
  });
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/dashboard/orders/${orderId}`);
  if (!res.ok) redirect(`/dashboard/orders/${orderId}?err=transition`);
}

/** Customer cancels a still-pending order, identified by its secret tracking code. */
export async function cancelOrderByCodeAction(code: string): Promise<void> {
  if (!(await limitByIp("cancel", 10, 10 * 60_000)).ok) return;
  if (!/^AK-[A-Z0-9]{10}$/.test(code)) return;
  const [o] = await db.select({ id: schema.orders.id }).from(schema.orders).where(eq(schema.orders.code, code)).limit(1);
  if (!o) return;
  await transitionOrder({ orderId: o.id, to: "cancelled", actor: "customer" });
  revalidatePath(`/order/${code}`);
}
