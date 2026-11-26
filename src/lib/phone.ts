import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";
import { defaultCountry } from "@/config/phone";
import { toFaDigits, toLatinDigits } from "./format";

/**
 * Normalize ANY valid phone number in the world to E.164 (e.g. +93700123456, +989123456789), or null.
 * - "+98 912 …" and "0098 912 …" are international; anything else is read as a national number of DEFAULT_COUNTRY.
 * - Persian/Arabic digits, spaces, dashes and brackets are accepted.
 * - Validity comes from Google's libphonenumber metadata (length + prefix rules per country).
 * This applies NO country policy; see isCountryAllowed in config/phone.ts.
 */
export function normalizePhone(input: string): string | null {
  const s = toLatinDigits(input).trim().replace(/^00/, "+");
  if (!/^\+?[\d\s\-().]+$/.test(s)) return null;
  const p = parsePhoneNumberFromString(s, defaultCountry() as CountryCode);
  return p && p.isValid() ? p.number : null;
}

/** +93700123456 → ۰۷۰ ۰۱۲ ۳۴۵۶ (default country, national style); other countries: +98 912 345 6789 (Persian digits). */
export function fmtPhone(e164: string | null | undefined): string {
  if (!e164) return "";
  const p = parsePhoneNumberFromString(e164);
  if (!p) return toFaDigits(e164);
  return toFaDigits(p.country === defaultCountry() ? p.formatNational() : p.formatInternational());
}
