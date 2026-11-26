import { randomBytes } from "node:crypto";

const MAP: Record<string, string> = {
  ا: "a", آ: "a", ب: "b", پ: "p", ت: "t", ث: "s", ج: "j", چ: "ch", ح: "h", خ: "kh", د: "d", ذ: "z",
  ر: "r", ز: "z", ژ: "zh", س: "s", ش: "sh", ص: "s", ض: "z", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f",
  ق: "q", ک: "k", گ: "g", ل: "l", م: "m", ن: "n", و: "o", ه: "h", ی: "i", ء: "", ئ: "i", ؤ: "o", ة: "h",
};

/** Turns anything typed (Dari, English, capitals, spaces, symbols) into a clean address piece. May be short or empty. */
export function cleanSlug(input: string): string {
  return [...input.toLowerCase()]
    .map((ch) => (ch in MAP ? MAP[ch] : ch))
    .join("")
    .normalize("NFKD")
    .replace(/[‌‍]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

/** "خیاطی گل‌ها" → "khiati-golha". Falls back to a random id if nothing usable remains. */
export function slugify(input: string): string {
  const latin = cleanSlug(input);
  return latin.length >= 3 ? latin : `shop-${randomBytes(3).toString("hex")}`;
}

const RESERVED = new Set([
  "admin", "api", "login", "register", "dashboard", "onboarding", "shop", "shops", "product",
  "products", "cart", "order", "track", "uploads", "new", "settings", "about", "help",
]);
export const isReservedSlug = (s: string) => RESERVED.has(s);
