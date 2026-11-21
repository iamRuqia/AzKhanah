import { headers } from "next/headers";
import { pickClientIp } from "./client-ip";

/**
 * Fixed-window in-memory rate limiter.
 * Good enough for a single server instance (MVP). When running several instances,
 * swap the Map for Redis/Upstash behind the same function signature.
 */
type Bucket = { count: number; resetAt: number };
const g = globalThis as unknown as { __azkhanaRl?: Map<string, Bucket> };
const buckets = (g.__azkhanaRl ??= new Map<string, Bucket>());

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt < now) buckets.delete(k);
  }
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  b.count += 1;
  return b.count <= limit
    ? { ok: true, retryAfterSec: 0 }
    : { ok: false, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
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
