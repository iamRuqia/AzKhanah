"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { t } from "@/i18n";
import { destroyOtherSessions, endSession, getCurrentUser, hashPassword, homeFor, startSession, verifyPassword } from "@/lib/auth";
import { fail, zodFail, type FormState } from "@/lib/form-state";
import { limitByIp, rateLimit } from "@/lib/rate-limit";
import { formToObject, loginSchema, passwordChangeSchema, registerSchema } from "@/lib/validation";

// Constant-time-ish defence against user enumeration: always do one scrypt verification.
const DUMMY_HASH = `scrypt$${"00".repeat(16)}$${"00".repeat(64)}`;

const safeNext = (v: unknown) => (typeof v === "string" && /^\/[a-zA-Z0-9\-_/]*$/.test(v) && !v.startsWith("//") ? v : null);

export async function registerAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await limitByIp("register", 10, 60 * 60_000)).ok) return fail(t.v.tooMany, fd);

  const parsed = registerSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  const { name, phone, password } = parsed.data;

  const existing = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.phone, phone)).limit(1);
  if (existing.length) return fail(t.v.phoneTaken, fd, { phone: t.v.phoneTaken });

  const [user] = await db
    .insert(schema.users)
    .values({ name, phone, passwordHash: await hashPassword(password), role: "seller" })
    .returning({ id: schema.users.id });
  await startSession(user.id);
  redirect("/onboarding");
}

export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  const { phone, password } = parsed.data;

  if (!(await limitByIp("login", 30, 10 * 60_000)).ok || !rateLimit(`login:${phone}`, 8, 10 * 60_000).ok) {
    return fail(t.v.tooMany, fd);
  }

  const [user] = await db.select().from(schema.users).where(eq(schema.users.phone, phone)).limit(1);
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return fail(t.v.wrongCredentials, fd);
  if (user.status !== "active") return fail(t.v.accountSuspended, fd);

  await startSession(user.id);
  redirect(safeNext(fd.get("next")) ?? homeFor(user.role));
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/");
}

export async function changePasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return fail(t.v.notAllowed);
  const parsed = passwordChangeSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error, fd);
  if (!rateLimit(`pwchange:${user.id}`, 5, 10 * 60_000).ok) return fail(t.v.tooMany);

  if (!(await verifyPassword(parsed.data.current, user.passwordHash))) {
    return fail(t.settings.wrongCurrent, fd, { current: t.settings.wrongCurrent });
  }
  await db
    .update(schema.users)
    .set({ passwordHash: await hashPassword(parsed.data.password) })
    .where(eq(schema.users.id, user.id));
  await destroyOtherSessions(user.id); // a stolen/forgotten session must not survive a password change
  return { ok: true, message: t.settings.passwordChanged };
}
