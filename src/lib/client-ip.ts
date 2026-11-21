/**
 * Picks the real client IP from proxy headers.
 *
 * A client can send its own `X-Forwarded-For`; every proxy then APPENDS the address it saw. So the first entry is
 * attacker-controlled and must not be used for rate limiting. We count `hops` trusted proxies from the RIGHT:
 *   hops = 1 (default) → the address added by the single proxy in front of us (Vercel, Cloudflare, a tunnel, Nginx…)
 * Set TRUSTED_PROXY_HOPS to the number of proxies in front of the app.
 * TRUSTED_PROXY_HOPS=0 means "headers cannot be trusted" (e.g. a tunnel that forwards the client's own header
 * untouched): they are ignored and everyone shares the "local" bucket. With no proxy at all (local dev) there is
 * no header and the result is also "local".
 */
export function pickClientIp(xff: string | null | undefined, realIp: string | null | undefined, hops = 1): string {
  if (hops <= 0) return "local"; // no trusted proxy: proxy headers are attacker-controlled, ignore them
  const parts = (xff ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length) {
    const i = Math.max(parts.length - Math.max(hops, 1), 0);
    return parts[i].slice(0, 64);
  }
  return (realIp ?? "").trim().slice(0, 64) || "local";
}
