import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Shop, User } from "@/db/schema";

export { hashPassword, verifyPassword } from "./password";

export const SESSION_COOKIE = "azk_session";
const SESSION_DAYS = 30;

/* ───── Sessions: random token in the cookie, only its SHA-256 hash in the DB ───── */
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Creates a session row and returns the raw token (caller decides: cookie or API response). */
export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insert(schema.sessions).values({ id: hashToken(token), userId, expiresAt });
  return { token, expiresAt };
}

export async function startSession(userId: string): Promise<void> {
  const { token, expiresAt } = await createSession(userId);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(schema.sessions).where(eq(schema.sessions.id, hashToken(token)));
  jar.delete(SESSION_COOKIE);
}

/** Sign the user out everywhere EXCEPT the device making this request (used after a password change). */
export async function destroyOtherSessions(userId: string): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const keep = token ? hashToken(token) : null;
  await db
    .delete(schema.sessions)
    .where(keep ? and(eq(schema.sessions.userId, userId), ne(schema.sessions.id, keep)) : eq(schema.sessions.userId, userId));
}

export async function destroyUserSessions(userId: string): Promise<void> {
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, userId));
}

async function userFromToken(token: string | undefined): Promise<User | null> {
  if (!token) return null;
  const rows = await db
    .select({ user: schema.users })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, hashToken(token)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);
  const user = rows[0]?.user;
  return user && user.status === "active" ? user : null;
}

/** Current user from the session cookie, or from `Authorization: Bearer <token>` (mobile app). */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const h = await headers();
  const bearer = h.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (bearer) return userFromToken(bearer);
  return userFromToken((await cookies()).get(SESSION_COOKIE)?.value);
});

/* ───── Authorization guards (always called on the server, in layouts, pages and actions) ───── */
export const homeFor = (role: User["role"]) => (role === "admin" ? "/admin" : role === "seller" ? "/dashboard" : "/");

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export const getMyShop = cache(async (ownerId: string): Promise<Shop | null> => {
  const rows = await db.select().from(schema.shops).where(eq(schema.shops.ownerId, ownerId)).limit(1);
  return rows[0] ?? null;
});

/** Seller + their shop. Every dashboard query is scoped by `shop.id` from here — never from client input. */
export async function requireSeller(): Promise<{ user: User; shop: Shop }> {
  const user = await requireUser();
  if (user.role !== "seller") redirect(homeFor(user.role));
  const shop = await getMyShop(user.id);
  if (!shop) redirect("/onboarding");
  return { user, shop };
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "admin") redirect(homeFor(user.role));
  return user;
}
