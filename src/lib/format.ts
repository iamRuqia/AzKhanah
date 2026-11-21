/** Locale-aware formatting. Dari (Afghan Persian) uses Persian digits and the Afghan Solar Hijri calendar. */

const LOCALE = "fa-AF-u-nu-arabext";
const nf = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const TZ = "Asia/Kabul";

export function fmtNum(n: number | string | null | undefined): string {
  if (n === null || n === undefined || n === "") return "";
  const v = typeof n === "string" ? Number(n) : n;
  return Number.isFinite(v) ? nf.format(v) : String(n);
}

/** 12500 → «۱۲٬۵۰۰ افغانی» */
export function fmtMoney(n: number | null | undefined): string {
  return `${fmtNum(n ?? 0)} افغانی`;
}

/** Compact version for tight spaces (stat cards, charts). */
export function fmtCompact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${fmtNum(Math.round((n / 1_000_000) * 10) / 10)} میلیون`;
  if (abs >= 10_000) return `${fmtNum(Math.round(n / 1000))} هزار`;
  return fmtNum(n);
}

const dateFmt = new Intl.DateTimeFormat("fa-AF-u-ca-persian-nu-arabext", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: TZ,
});
const dateTimeFmt = new Intl.DateTimeFormat("fa-AF-u-ca-persian-nu-arabext", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: TZ,
});
const shortDayFmt = new Intl.DateTimeFormat("fa-AF-u-ca-persian-nu-arabext", {
  month: "short",
  day: "numeric",
  timeZone: TZ,
});
const monthFmt = new Intl.DateTimeFormat("fa-AF-u-ca-persian-nu-arabext", {
  year: "numeric",
  month: "long",
  timeZone: TZ,
});

const toDate = (d: Date | string) => (typeof d === "string" ? new Date(d) : d);
export const fmtDate = (d: Date | string) => dateFmt.format(toDate(d));
export const fmtDateTime = (d: Date | string) => dateTimeFmt.format(toDate(d));
export const fmtShortDay = (d: Date | string) => shortDayFmt.format(toDate(d));
export const fmtMonth = (d: Date | string) => monthFmt.format(toDate(d));

/** "۳ ساعت پیش" style relative time. */
export function fmtRelative(d: Date | string): string {
  const diff = Date.now() - toDate(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "همین حالا";
  if (m < 60) return `${fmtNum(m)} دقیقه پیش`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${fmtNum(h)} ساعت پیش`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${fmtNum(days)} روز پیش`;
  return fmtDate(d);
}

/** Convert Persian (۰-۹) and Arabic-Indic (٠-٩) digits to ASCII. */
export function toLatinDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[٬،,]/g, "")
    .replace(/٫/g, ".");
}

/** Normalize Arabic letter variants and strip control characters so search and storage are consistent. */
export function normalizeText(input: string): string {
  return input
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ۀ/g, "ه")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‎‏‪-‮]/g, "")
    .trim();
}

/**
 * Normalize an Afghan mobile number to E.164 (+93 7X XXX XXXX).
 * Accepts 0700123456, 700123456, +93700123456, 0093700123456, with Persian digits/spaces.
 */
export function normalizePhone(input: string): string | null {
  let s = toLatinDigits(input).replace(/[\s\-().]/g, "");
  if (s.startsWith("+")) s = s.slice(1);
  if (s.startsWith("0093")) s = s.slice(4);
  else if (s.startsWith("93") && s.length === 11) s = s.slice(2);
  else if (s.startsWith("0")) s = s.slice(1);
  return /^7\d{8}$/.test(s) ? `+93${s}` : null;
}

/** +93700123456 → ۰۷۰۰ ۱۲۳ ۴۵۶ (display) */
export function fmtPhone(e164: string | null | undefined): string {
  if (!e164) return "";
  const local = "0" + e164.replace(/^\+93/, "");
  return toFaDigits(`${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`);
}

/** ASCII digits → Persian digits (for strings that are not plain numbers). */
export function toFaDigits(s: string): string {
  return s.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

/** wa.me link for a stored E.164 number. */
export function whatsappUrl(e164: string, text?: string): string {
  const n = e164.replace(/\D/g, "");
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
