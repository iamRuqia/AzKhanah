import { bumpProductView } from "@/data/catalog";
import { rateLimit } from "@/lib/rate-limit";

/** Crawlers, link previews, and scripted clients. A normal browser UA does not match. */
const BOT_UA =
  /bot\b|crawler|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|headless|lighthouse|pingdom|uptimerobot|bytespider|gptbot|claudebot|amazonbot|applebot|bingpreview|embedly|quora link preview/i;

const VIEW_WINDOW_MS = 6 * 60 * 60 * 1000;

export function isBotUserAgent(ua: string | null | undefined): boolean {
  const value = (ua ?? "").trim();
  if (value.length < 12) return true;
  return BOT_UA.test(value);
}

/**
 * Records one view for the popular sort.
 * The product page itself does not increment: crawlers fetching HTML never reach here,
 * and the same visitor + product counts at most once per six hours.
 */
export async function recordProductView(productId: string, ua: string | null | undefined, ip: string): Promise<boolean> {
  if (isBotUserAgent(ua)) return false;
  const key = `view:${ip || "local"}:${productId}`;
  if (!(await rateLimit(key, 1, VIEW_WINDOW_MS)).ok) return false;
  return bumpProductView(productId);
}
