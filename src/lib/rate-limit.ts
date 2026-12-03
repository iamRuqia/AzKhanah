import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db, schema } from "@/db";
import { pickClientIp } from "./client-ip";

/**
 * Fixed-window rate limiter stored in Postgres.
 * Every app instance reads and writes the same rows, so a second server or a new
 * serverless instance cannot reset the count. The window is one statement
 * (`insert … on conflict`) so two requests at once cannot both slip under the limit.
 */
/** Guest checkout: 8 orders per hour for one phone. The website and the mobile API share this key. */
export const CHECKOUT_PHONE_LIMIT = 8;
export const CHECKOUT_PHONE_WINDOW_MS = 60 * 60_000;
export const checkoutPhoneKey = (phone: string) => `checkout:${phone}`;

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<{ ok: boolean; retryAfterSec: number }> {
  const ms = Math.max(1, Math.floor(windowMs));
  const [row] = await db
    .insert(schema.rateLimits)
    .values({
      key,
      count: 1,
      resetAt: sql`now() + (${ms} * interval '1 millisecond')`,
    })
    .onConflictDoUpdate({
      target: schema.rateLimits.key,
      set: {
        count: sql`case when ${schema.rateLimits.resetAt} <= now() then 1 else ${schema.rateLimits.count} + 1 end`,
        resetAt: sql`case when ${schema.rateLimits.resetAt} <= now() then excluded.reset_at else ${schema.rateLimits.resetAt} end`,
      },
    })
    .returning({ count: schema.rateLimits.count, resetAt: schema.rateLimits.resetAt });

  if (!row) return { ok: false, retryAfterSec: Math.ceil(ms / 1000) };

  if (Math.random() < 0.02) {
    try {
      await db.delete(schema.rateLimits).where(sql`${schema.rateLimits.resetAt} < now()`);
    } catch {
      /* a missed cleanup does not change the count already recorded */
    }
  }

  const resetAt = row.resetAt instanceof Date ? row.resetAt : new Date(row.resetAt);
  if (row.count <= limit) return { ok: true, retryAfterSec: 0 };
  return { ok: false, retryAfterSec: Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 1000)) };
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  const raw = process.env.TRUSTED_PROXY_HOPS;
  const hops = raw !== undefined && raw !== "" && !Number.isNaN(Number(raw)) ? Number(raw) : 1;
  return pickClientIp(h.get("x-forwarded-for"), h.get("x-real-ip"), hops);
}

/** Convenience: limit by "<scope>:<ip>". */
export async function limitByIp(scope: string, limit: number, windowMs: number) {
  const ip = await clientIp();
  // When visitors cannot be told apart (shared "local" bucket) a per-IP limit would lock everybody out after a
  // handful of users, so it is relaxed ×10. Per-account limits (per phone number) are unaffected.
  return rateLimit(`${scope}:${ip}`, ip === "local" ? limit * 10 : limit, windowMs);
}
