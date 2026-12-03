/**
 * Solar Hijri (Jalali) calendar — the calendar Afghan sellers use day to day.
 * Pure arithmetic (33-year cycle algorithm), checked in the test suite against ICU's `persian` calendar
 * for every day 2000–2060. Dates travel as ISO strings (Gregorian "YYYY-MM-DD") and Hijri months as "YYYY-MM".
 */

/** Dari / Afghan month names. */
export const JALALI_MONTHS = [
  "حمل", "ثور", "جوزا", "سرطان", "اسد", "سنبله", "میزان", "عقرب", "قوس", "جدی", "دلو", "حوت",
] as const;

export function toJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy > 1600 ? 979 : 0;
  gy -= gy > 1600 ? 1600 : 621;
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) - 80 + gd + gdm[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return [jy, jm, jd];
}

export function toGregorian(jy: number, jm: number, jd: number): [number, number, number] {
  jy += 1595;
  let days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const months = [0, 31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  while (gm < 13 && gd > months[gm]) gd -= months[gm++];
  return [gy, gm, gd];
}

const pad = (n: number) => String(n).padStart(2, "0");
const iso = ([y, m, d]: [number, number, number]) => `${y}-${pad(m)}-${pad(d)}`;

/** Gregorian ISO day → Solar Hijri [year, month, day], or null when the string is not a date. */
export function isoToJalaliParts(isoDay: string): [number, number, number] | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDay)) return null;
  const [y, m, d] = isoDay.split("-").map(Number);
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return toJalali(y, m, d);
}

/** Solar Hijri parts → Gregorian ISO day, or null when that day does not exist (for example 31 in a 30-day month). */
export function jalaliPartsToIso(jy: number, jm: number, jd: number): string | null {
  if (!Number.isInteger(jy) || !Number.isInteger(jm) || !Number.isInteger(jd)) return null;
  if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
  const g = toGregorian(jy, jm, jd);
  const back = toJalali(g[0], g[1], g[2]);
  if (back[0] !== jy || back[1] !== jm || back[2] !== jd) return null;
  return iso(g);
}

export function jalaliMonthLength(jy: number, jm: number): number {
  for (let day = 31; day >= 29; day--) if (jalaliPartsToIso(jy, jm, day)) return day;
  return 29;
}

export const isJalaliMonth = (v: unknown): v is string => typeof v === "string" && /^1[34]\d{2}-(0[1-9]|1[0-2])$/.test(v);

/** The Hijri month ("1405-08") that contains a Gregorian ISO day. */
export function jalaliMonthOf(isoDay: string): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  const [jy, jm] = toJalali(y, m, d);
  return `${jy}-${pad(jm)}`;
}

export function shiftJalaliMonth(ym: string, delta: number): string {
  const [jy, jm] = ym.split("-").map(Number);
  const idx = jy * 12 + (jm - 1) + delta;
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}`;
}

/** First and last Gregorian day (ISO) of a Hijri month. */
export function jalaliMonthBounds(ym: string): { from: string; to: string } {
  const [jy, jm] = ym.split("-").map(Number);
  const next = shiftJalaliMonth(ym, 1).split("-").map(Number);
  const from = toGregorian(jy, jm, 1);
  const nextFirst = toGregorian(next[0], next[1], 1);
  const last = new Date(Date.UTC(nextFirst[0], nextFirst[1] - 1, nextFirst[2] - 1));
  return { from: iso(from), to: last.toISOString().slice(0, 10) };
}

/** "عقرب ۱۴۰۵" */
export function jalaliMonthLabel(ym: string): string {
  const [jy, jm] = ym.split("-").map(Number);
  return `${JALALI_MONTHS[jm - 1]} ${String(jy).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)])}`;
}
