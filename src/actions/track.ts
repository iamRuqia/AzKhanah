"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { t } from "@/i18n";
import { fail, type FormState } from "@/lib/form-state";
import { limitByIp } from "@/lib/rate-limit";

/** Order lookup by tracking code. Rate-limited so codes cannot be brute-forced. */
export async function trackOrderAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await limitByIp("track", 15, 10 * 60_000)).ok) return fail(t.v.tooMany, fd);
  const code = String(fd.get("code") ?? "").trim().toUpperCase().replace(/\s/g, "");
  if (!/^AK-[A-Z0-9]{10}$/.test(code)) return fail(t.order.notFound, fd, { code: t.order.notFound });
  const [o] = await db.select({ id: schema.orders.id }).from(schema.orders).where(eq(schema.orders.code, code)).limit(1);
  if (!o) return fail(t.order.notFound, fd, { code: t.order.notFound });
  redirect(`/order/${code}`);
}
