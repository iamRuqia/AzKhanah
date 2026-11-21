"use server";

import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { t } from "@/i18n";
import { fail, zodFail, type FormState } from "@/lib/form-state";
import { limitByIp } from "@/lib/rate-limit";
import { formToObject, reportSchema } from "@/lib/validation";

/** Anyone can report a listing; moderators review reports in the admin panel. */
export async function reportProductAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await limitByIp("report", 5, 60 * 60_000)).ok) return fail(t.v.tooMany, fd);
  const parsed = reportSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  const d = parsed.data;
  const exists = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.id, d.productId)).limit(1);
  if (!exists.length) return fail(t.v.notFound);
  await db.insert(schema.reports).values({ productId: d.productId, reason: d.reason, details: d.details, reporterContact: d.contact });
  return { ok: true, message: t.market.reportThanks };
}
